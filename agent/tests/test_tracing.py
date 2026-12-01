from __future__ import annotations

import json
from dataclasses import replace
from typing import Any

from conftest import FakeLLM, answer_reply, tool_reply
from rexcel_agent.agent import PortfolioAgent
from rexcel_agent.config import load_settings
from rexcel_agent.tracing import LangSmithTracer, trace_id_to_run_uuid


class FakeLangSmithClient:
    """Client giả lập LangSmith SDK để kiểm tra luồng gửi trace & feedback offline."""

    def __init__(self, fail_on_call: bool = False) -> None:
        self.fail_on_call = fail_on_call
        self.created_runs: list[dict[str, Any]] = []
        self.updated_runs: list[dict[str, Any]] = []
        self.feedbacks: list[dict[str, Any]] = []

    def create_run(self, **kwargs: Any) -> None:
        if self.fail_on_call:
            raise RuntimeError("LangSmith network down")
        self.created_runs.append(kwargs)

    def update_run(self, **kwargs: Any) -> None:
        if self.fail_on_call:
            raise RuntimeError("LangSmith network down")
        self.updated_runs.append(kwargs)

    def create_feedback(self, **kwargs: Any) -> None:
        if self.fail_on_call:
            raise RuntimeError("LangSmith network down")
        self.feedbacks.append(kwargs)


def test_tracing_disabled_by_default(settings):
    tracer = LangSmithTracer(settings)
    assert tracer.active is False
    status = tracer.status()
    assert status["enabled"] is False
    assert status["active"] is False
    assert status["project"] == "rexcel-portfolio-agent"
    assert "langsmith_api_key" not in status


def test_config_loads_langsmith_section_and_env_override(tmp_path, monkeypatch):
    env_file = tmp_path / ".env"
    env_file.write_text("OPENAI_API_KEY=sk-test\nLANGSMITH_API_KEY=lsv2_pt_realkey\n", encoding="utf-8")
    cfg_file = tmp_path / "agent_config.toml"
    cfg_file.write_text(
        '[langsmith]\nenabled = false\nproject = "custom-project"\nsync_feedback = false\ntags = ["vinuni"]\n',
        encoding="utf-8",
    )
    monkeypatch.delenv("LANGSMITH_TRACING", raising=False)
    monkeypatch.delenv("LANGSMITH_PROJECT", raising=False)
    monkeypatch.delenv("LANGSMITH_API_KEY", raising=False)

    loaded = load_settings(env_file=env_file, config_file=cfg_file)
    assert loaded.langsmith_enabled is False
    assert loaded.has_langsmith_key is True
    assert loaded.langsmith_project == "custom-project"
    assert loaded.langsmith_sync_feedback is False
    assert loaded.langsmith_tags == ("vinuni",)

    monkeypatch.setenv("LANGSMITH_TRACING", "true")
    monkeypatch.setenv("LANGSMITH_PROJECT", "env-override-project")
    loaded_override = load_settings(env_file=env_file, config_file=cfg_file)
    assert loaded_override.langsmith_enabled is True
    assert loaded_override.langsmith_project == "env-override-project"


def test_trace_id_to_uuid_is_deterministic():
    u1 = trace_id_to_run_uuid("a1b2c3d4e5f6")
    u2 = trace_id_to_run_uuid("a1b2c3d4e5f6")
    u3 = trace_id_to_run_uuid("f6e5d4c3b2a1")
    assert u1 == u2
    assert u1 != u3


def test_agent_records_masked_trace_and_feedback_to_langsmith(settings, portfolio, store):
    active_settings = replace(
        settings,
        langsmith_enabled=True,
        langsmith_api_key="lsv2_pt_test123",
        langsmith_project="rexcel-test",
    )
    fake_ls = FakeLangSmithClient()
    tracer = LangSmithTracer(active_settings, client=fake_ls)
    assert tracer.active is True

    llm = FakeLLM(
        replies=[
            tool_reply("find_at_risk_projects", {"overdue_days_threshold": 30}),
            answer_reply(),
        ],
    )
    agent = PortfolioAgent(active_settings, portfolio, llm, store, tracer=tracer)

    result = agent.ask(
        "Kiểm tra đề tài của PGS.TS. Trần Quốc Bảo (bao.tran@vinuni.edu.vn) có nguy cơ trễ hạn không?",
        role="research_office",
    )

    assert result.revisions == 0
    assert result.judge["passed"] is True

    # Dữ liệu đẩy lên LangSmith tuyệt đối đã che PII
    dumped_runs = json.dumps(
        [{"inputs": r.get("inputs"), "outputs": r.get("outputs")} for r in fake_ls.created_runs]
        + [{"outputs": u.get("outputs")} for u in fake_ls.updated_runs],
        ensure_ascii=False,
        default=str,
    )
    assert "bao.tran@vinuni.edu.vn" not in dumped_runs
    assert "Trần Quốc Bảo" not in dumped_runs
    assert "[EMAIL_1]" in dumped_runs
    assert "[PERSON_" in dumped_runs

    # Gồm 1 root chain run + 1 child tool run
    chain_runs = [r for r in fake_ls.created_runs if r["run_type"] == "chain"]
    tool_runs = [r for r in fake_ls.created_runs if r["run_type"] == "tool"]
    assert len(chain_runs) == 1
    assert len(tool_runs) == 1
    assert tool_runs[0]["name"] == "find_at_risk_projects"
    assert tool_runs[0]["parent_run_id"] == chain_runs[0]["id"]
    assert chain_runs[0]["id"] == trace_id_to_run_uuid(result.trace_id)

    # Đồng bộ feedback 👍/👎 khớp cùng run_id
    assert tracer.send_feedback(result.trace_id, "up", "Số liệu chính xác") is True
    user_fb = [f for f in fake_ls.feedbacks if f["key"] == "user_rating"]
    assert len(user_fb) == 1
    assert user_fb[0]["run_id"] == trace_id_to_run_uuid(result.trace_id)
    assert user_fb[0]["score"] == 1.0
    assert user_fb[0]["comment"] == "Số liệu chính xác"


def test_langsmith_errors_fail_open_without_breaking_agent(settings, portfolio, store):
    active_settings = replace(
        settings,
        langsmith_enabled=True,
        langsmith_api_key="lsv2_pt_test123",
    )
    broken_ls = FakeLangSmithClient(fail_on_call=True)
    tracer = LangSmithTracer(active_settings, client=broken_ls)
    llm = FakeLLM(
        replies=[
            tool_reply("find_at_risk_projects", {"overdue_days_threshold": 30}),
            answer_reply(),
        ],
    )
    agent = PortfolioAgent(active_settings, portfolio, llm, store, tracer=tracer)

    # Dù LangSmith sập mạng, agent vẫn trả lời bình thường
    result = agent.ask("Tổng hợp rủi ro dự án quý này", role="research_office")
    assert result.answer["intent"] == "risk_summary"
    assert tracer.send_feedback(result.trace_id, "down", "Thử lỗi mạng") is False
