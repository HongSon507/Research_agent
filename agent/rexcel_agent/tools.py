"""Tool chỉ-đọc mà agent được gọi (FR-44 → FR-47).

Mọi chỉ số đều tính bằng code ở đây, không để LLM tự tính (PRD 6.5).
Không có tool nào ghi dữ liệu: phê duyệt, đổi ngân sách, đóng dự án là việc của con người (FR-52).
Mỗi tool chỉ thấy danh sách đề tài đã lọc theo quyền của người hỏi (FR-51).
"""

from __future__ import annotations

import json
from collections import Counter
from typing import Any, Callable

from .data import disbursed_total

Project = dict[str, Any]

STATUSES = ["Draft", "Submitted", "Under Review", "Approved", "Rejected", "In Progress", "Completed", "Closed"]


def _nullable(schema: dict[str, Any]) -> dict[str, Any]:
    return {**schema, "type": [schema["type"], "null"]}


TOOL_SCHEMAS: dict[str, dict[str, Any]] = {
    "get_portfolio_overview": {
        "description": "Tổng quan danh mục: số đề tài theo trạng thái, theo khoa/viện, tổng ngân sách. Dùng cho câu hỏi chung.",
        "parameters": {"type": "object", "properties": {}, "required": [], "additionalProperties": False},
    },
    "list_projects": {
        "description": "Liệt kê đề tài (mã, tên, khoa, trạng thái, PI, ngân sách) có lọc. Truyền null cho bộ lọc không dùng.",
        "parameters": {
            "type": "object",
            "properties": {
                "faculty": _nullable({"type": "string", "description": "Tên khoa/viện, khớp một phần, không phân biệt hoa thường"}),
                "status": _nullable({"type": "string", "enum": STATUSES + [None]}),
                "domain": _nullable({"type": "string", "description": "Lĩnh vực, khớp một phần"}),
                "year": _nullable({"type": "integer"}),
            },
            "required": ["faculty", "status", "domain", "year"],
            "additionalProperties": False,
        },
    },
    "get_project_detail": {
        "description": "Chi tiết một đề tài theo mã: milestones, deliverables, giải ngân, báo cáo, công bố.",
        "parameters": {
            "type": "object",
            "properties": {"project_code": {"type": "string", "description": "Mã đề tài, ví dụ RX-2026-001"}},
            "required": ["project_code"],
            "additionalProperties": False,
        },
    },
    "find_at_risk_projects": {
        "description": (
            "Tìm đề tài In Progress có nguy cơ chậm (FR-45, FR-46): milestone quá hạn >= ngưỡng ngày, "
            "thiếu báo cáo tiến độ, deliverable quan trọng đang at_risk. Trả về lý do cho từng đề tài."
        ),
        "parameters": {
            "type": "object",
            "properties": {"overdue_days_threshold": {"type": "integer", "description": "Ngưỡng số ngày quá hạn, mặc định 30"}},
            "required": ["overdue_days_threshold"],
            "additionalProperties": False,
        },
    },
    "analyze_budget": {
        "description": "Phân tích ngân sách và giải ngân (FR-47): tổng phê duyệt, đã giải ngân, tỷ lệ, các đợt bị gắn cờ. Lọc theo khoa nếu cần.",
        "parameters": {
            "type": "object",
            "properties": {"faculty": _nullable({"type": "string"})},
            "required": ["faculty"],
            "additionalProperties": False,
        },
    },
}


def build_tool_specs(enabled: tuple[str, ...]) -> list[dict[str, Any]]:
    """Định nghĩa tool theo định dạng function calling của OpenAI (strict)."""
    return [
        {
            "type": "function",
            "function": {
                "name": name,
                "description": TOOL_SCHEMAS[name]["description"],
                "parameters": TOOL_SCHEMAS[name]["parameters"],
                "strict": True,
            },
        }
        for name in enabled
    ]


def _matches(value: str | None, needle: str | None) -> bool:
    return needle is None or (value is not None and needle.strip().lower() in value.lower())


def _summary(p: Project) -> dict[str, Any]:
    return {
        "code": p["code"],
        "title": p["title"],
        "faculty": p.get("faculty"),
        "domain": p.get("domain"),
        "status": p.get("status"),
        "pi": p.get("piName"),
        "year": p.get("year"),
        "start_date": p.get("startDate"),
        "end_date": p.get("endDate"),
        "budget_approved_vnd": p.get("budgetApproved", 0),
    }


def get_portfolio_overview(projects: list[Project]) -> dict[str, Any]:
    return {
        "total_projects": len(projects),
        "by_status": dict(Counter(p.get("status") for p in projects)),
        "by_faculty": dict(Counter(p.get("faculty") for p in projects)),
        "total_budget_approved_vnd": sum(p.get("budgetApproved", 0) for p in projects),
        "project_codes": [p["code"] for p in projects],
    }


def list_projects(
    projects: list[Project],
    faculty: str | None = None,
    status: str | None = None,
    domain: str | None = None,
    year: int | None = None,
) -> dict[str, Any]:
    rows = [
        _summary(p)
        for p in projects
        if _matches(p.get("faculty"), faculty)
        and (status is None or p.get("status") == status)
        and _matches(p.get("domain"), domain)
        and (year is None or p.get("year") == year)
    ]
    return {"count": len(rows), "projects": rows}


def get_project_detail(projects: list[Project], project_code: str) -> dict[str, Any]:
    code = project_code.strip().upper()
    project = next((p for p in projects if p["code"].upper() == code), None)
    if project is None:
        return {"error": f"Không có đề tài {project_code} trong phạm vi quyền xem của người hỏi."}
    return {
        **_summary(project),
        "description": project.get("description"),
        "members": project.get("members", []),
        "missing_progress_report": bool(project.get("missingProgressReport")),
        "missing_report_period": project.get("missingReportPeriod"),
        "budget_anomaly_note": project.get("budgetAnomalyNote"),
        "budget_disbursed_vnd": disbursed_total(project),
        "milestones": [
            {k: m.get(k) for k in ("id", "title", "dueDate", "status", "daysOverdue", "progressPercent", "assignee")}
            for m in project.get("milestones", [])
        ],
        "deliverables": [
            {k: d.get(k) for k in ("id", "title", "type", "dueDate", "status", "isKey")}
            for d in project.get("deliverables", [])
        ],
        "disbursements": [
            {k: d.get(k) for k in ("id", "trancheName", "amount", "date", "status", "warningNote")}
            for d in project.get("disbursements", [])
        ],
        "publications_count": len(project.get("publications", [])),
        "closure_status": (project.get("closureSubmission") or {}).get("status"),
    }


def find_at_risk_projects(projects: list[Project], overdue_days_threshold: int = 30) -> dict[str, Any]:
    threshold = max(0, overdue_days_threshold)
    results = []
    for p in projects:
        if p.get("status") != "In Progress":
            continue
        reasons = []
        for m in p.get("milestones", []):
            days = m.get("daysOverdue") or 0
            if m.get("status") == "overdue" and days >= threshold:
                reasons.append({"type": "milestone_overdue", "record": m.get("title"), "days_overdue": days, "due_date": m.get("dueDate")})
        if p.get("missingProgressReport"):
            reasons.append({"type": "missing_progress_report", "record": p.get("missingReportPeriod") or "Báo cáo tiến độ"})
        for d in p.get("deliverables", []):
            if d.get("isKey") and d.get("status") == "at_risk":
                reasons.append({"type": "key_deliverable_at_risk", "record": d.get("title"), "due_date": d.get("dueDate")})
        if reasons:
            results.append({"code": p["code"], "title": p["title"], "pi": p.get("piName"), "reasons": reasons})
    return {
        "rule": f"status == 'In Progress' VÀ (milestone overdue >= {threshold} ngày HOẶC thiếu báo cáo tiến độ HOẶC deliverable quan trọng at_risk)",
        "projects_checked": sum(1 for p in projects if p.get("status") == "In Progress"),
        "at_risk_count": len(results),
        "at_risk": results,
    }


def analyze_budget(projects: list[Project], faculty: str | None = None) -> dict[str, Any]:
    scoped = [p for p in projects if _matches(p.get("faculty"), faculty)]
    approved = sum(p.get("budgetApproved", 0) for p in scoped)
    disbursed = sum(disbursed_total(p) for p in scoped)
    flagged = [
        {
            "code": p["code"],
            "anomaly_note": p.get("budgetAnomalyNote"),
            "flagged_tranches": [
                {"tranche": d.get("trancheName"), "amount_vnd": d.get("amount"), "warning": d.get("warningNote")}
                for d in p.get("disbursements", [])
                if d.get("status") == "flagged"
            ],
        }
        for p in scoped
        if p.get("budgetAnomalyNote") or any(d.get("status") == "flagged" for d in p.get("disbursements", []))
    ]
    return {
        "projects_count": len(scoped),
        "total_approved_vnd": approved,
        "total_disbursed_vnd": disbursed,
        "remaining_vnd": approved - disbursed,
        "disbursement_rate_percent": round(disbursed / approved * 100) if approved else 0,
        "per_project": [
            {"code": p["code"], "approved_vnd": p.get("budgetApproved", 0), "disbursed_vnd": disbursed_total(p)}
            for p in scoped
        ],
        "flagged_projects": flagged,
        "formula": "đã giải ngân = tổng amount của các đợt có status 'disbursed' hoặc 'flagged'",
    }


TOOL_FUNCTIONS: dict[str, Callable[..., dict[str, Any]]] = {
    "get_portfolio_overview": get_portfolio_overview,
    "list_projects": list_projects,
    "get_project_detail": get_project_detail,
    "find_at_risk_projects": find_at_risk_projects,
    "analyze_budget": analyze_budget,
}


def execute_tool(name: str, raw_arguments: str, projects: list[Project], enabled: tuple[str, ...]) -> str:
    """Chạy tool và trả kết quả dạng JSON string. Lỗi được trả về cho LLM thay vì làm sập vòng lặp."""
    if name not in enabled or name not in TOOL_FUNCTIONS:
        return json.dumps({"error": f"Tool '{name}' không được bật."}, ensure_ascii=False)
    try:
        args = json.loads(raw_arguments or "{}")
        if not isinstance(args, dict):
            raise ValueError("arguments phải là object")
        clean = {k: v for k, v in args.items() if v is not None}
        result = TOOL_FUNCTIONS[name](projects, **clean)
    except (ValueError, TypeError) as exc:
        result = {"error": f"Tham số không hợp lệ cho {name}: {exc}"}
    return json.dumps(result, ensure_ascii=False)
