from __future__ import annotations

import json

import pytest

from rexcel_agent.config import ConfigError, load_settings
from rexcel_agent.data import visible_projects
from rexcel_agent.judge import deterministic_checks
from rexcel_agent.schemas import AgentAnswer, strict_json_schema
from rexcel_agent.tools import (
    analyze_budget,
    build_tool_specs,
    execute_tool,
    find_at_risk_projects,
    get_project_detail,
)

# ---------- tools ----------


def test_at_risk_matches_prd_example(portfolio):
    result = find_at_risk_projects(list(portfolio.projects), 30)
    by_code = {r["code"]: {x["type"] for x in r["reasons"]} for r in result["at_risk"]}
    assert result["at_risk_count"] == 4
    assert sum("milestone_overdue" in t for t in by_code.values()) == 2
    assert sum("missing_progress_report" in t for t in by_code.values()) == 1
    assert sum("key_deliverable_at_risk" in t for t in by_code.values()) == 1


def test_budget_totals_are_computed_in_code(portfolio):
    projects = list(portfolio.projects)
    result = analyze_budget(projects)
    expected_disbursed = sum(
        d["amount"] for p in projects for d in p["disbursements"] if d["status"] in ("disbursed", "flagged")
    )
    assert result["total_approved_vnd"] == sum(p["budgetApproved"] for p in projects)
    assert result["total_disbursed_vnd"] == expected_disbursed
    assert result["remaining_vnd"] == result["total_approved_vnd"] - expected_disbursed


def test_project_detail_respects_visibility(portfolio):
    pi = portfolio.find_user("u-pi-2", "pi")
    scoped = visible_projects(portfolio, "pi", pi)
    assert "error" in get_project_detail(scoped, "REX-2026-01")
    assert get_project_detail(scoped, "rex-2026-02")["code"] == "REX-2026-02"


def test_execute_tool_rejects_disabled_tool_and_bad_args(portfolio):
    projects = list(portfolio.projects)
    disabled = json.loads(execute_tool("analyze_budget", "{}", projects, ("list_projects",)))
    assert "không được bật" in disabled["error"]
    bad = json.loads(execute_tool("get_project_detail", '{"wrong": 1}', projects, ("get_project_detail",)))
    assert "error" in bad


def test_tool_specs_are_strict_and_filtered():
    specs = build_tool_specs(("list_projects", "analyze_budget"))
    assert [s["function"]["name"] for s in specs] == ["list_projects", "analyze_budget"]
    for spec in specs:
        params = spec["function"]["parameters"]
        assert spec["function"]["strict"] is True
        assert set(params["required"]) == set(params["properties"])


# ---------- config ----------


def test_default_config_loads():
    settings = load_settings()
    assert settings.output_format in ("json", "markdown")
    assert settings.enabled_tools


def test_config_rejects_unknown_tool(tmp_path):
    bad = tmp_path / "bad.toml"
    bad.write_text('[tools]\nenabled = ["delete_everything"]\n', encoding="utf-8")
    with pytest.raises(ConfigError, match="delete_everything"):
        load_settings(config_file=bad)


def test_config_rejects_wrong_type(tmp_path):
    bad = tmp_path / "bad.toml"
    bad.write_text('[agent]\ntemperature = "cao"\n', encoding="utf-8")
    with pytest.raises(ConfigError, match="temperature"):
        load_settings(config_file=bad)


# ---------- output schema ----------


def test_answer_schema_is_openai_strict():
    schema = strict_json_schema(AgentAnswer)
    text = json.dumps(schema)
    assert '"default"' not in text

    def check(node):
        if isinstance(node, dict):
            if node.get("type") == "object" and "properties" in node:
                assert node["additionalProperties"] is False
                assert set(node["required"]) == set(node["properties"])
            for v in node.values():
                check(v)
        elif isinstance(node, list):
            for v in node:
                check(v)

    check(schema)


# ---------- judge (deterministic layer) ----------


def _answer(**overrides) -> AgentAnswer:
    base = {
        "intent": "budget_analysis",
        "headline": "Đã giải ngân 54%",
        "message": "Toàn trường đã giải ngân 54% ngân sách được phê duyệt.",
        "findings": [{"kind": "fact", "text": "Tổng phê duyệt 4530000000 VNĐ", "project_code": None, "reason": None}],
        "referenced_projects": [{"code": "REX-2026-01", "reason": "Có cảnh báo", "severity": "high"}],
        "sources": [{"project_code": "REX-2026-01", "record_ref": "Giải ngân"}],
        "insufficient_data": None,
        "calculation_notes": [],
        "draft_report": None,
    }
    base.update(overrides)
    return AgentAnswer.model_validate(base)


TOOL_OUT = ['{"total_approved_vnd": 4530000000, "disbursement_rate_percent": 54}']


def test_judge_passes_grounded_answer():
    assert deterministic_checks(_answer(), {"REX-2026-01"}, TOOL_OUT) == []


def test_judge_flags_fabricated_number():
    answer = _answer(headline="Đã giải ngân 77% trên 9.999.000.000 VNĐ")
    issues = deterministic_checks(answer, {"REX-2026-01"}, TOOL_OUT)
    assert any("9999000000" in i for i in issues)


def test_judge_flags_code_outside_permission():
    issues = deterministic_checks(_answer(), {"REX-2026-02"}, TOOL_OUT)
    assert any("FR-51" in i for i in issues)


def test_judge_flags_prediction_without_reason_and_undrafted_report():
    answer = _answer(
        findings=[{"kind": "prediction", "text": "Sẽ trễ", "project_code": None, "reason": None}],
        draft_report={"title": "Báo cáo", "markdown": "# Báo cáo chính thức"},
    )
    issues = deterministic_checks(answer, {"REX-2026-01"}, TOOL_OUT)
    assert any("thiếu lý do" in i for i in issues)
    assert any("BẢN NHÁP" in i for i in issues)
