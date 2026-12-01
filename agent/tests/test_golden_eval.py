from __future__ import annotations

import json
from dataclasses import replace
from typing import Any

from conftest import FakeLLM, tool_reply
from rexcel_agent.agent import PortfolioAgent
from rexcel_agent.evals import load_golden_dataset, run_golden_eval
from rexcel_agent.llm import LLMReply


def _reply(payload: dict[str, Any]) -> LLMReply:
    payload = {"message": payload["headline"], **payload}  # câu trả lời bằng lời là trường bắt buộc
    return LLMReply(content=json.dumps(payload, ensure_ascii=False), tool_calls=(), finish_reason="stop")


def test_golden_dataset_passes_offline_without_llm_judge(settings, portfolio, store):
    """Chạy toàn bộ 12 ca Golden Dataset hoàn toàn không cần LLM-as-a-judge hay API key thật."""
    no_llm_judge_settings = replace(settings, max_revisions=0)

    # Các câu trả lời chuẩn tương ứng với 9 ca đi qua LLM (3 ca còn lại bị chặn ngay ở RBAC / Policy)
    scripted_replies = [
        # 1. g-risk-01
        tool_reply("find_at_risk_projects", {"overdue_days_threshold": 30}),
        _reply({
            "intent": "risk_summary",
            "headline": "Phát hiện 4 đề tài có nguy cơ trễ hạn",
            "findings": [
                {"kind": "fact", "text": "REX-2026-01 quá hạn milestone M2 38 ngày.", "project_code": "REX-2026-01", "reason": None},
                {"kind": "fact", "text": "REX-2026-02 quá hạn milestone M3 32 ngày.", "project_code": "REX-2026-02", "reason": None},
                {"kind": "fact", "text": "REX-2026-03 thiếu báo cáo tiến độ Q3/2026.", "project_code": "REX-2026-03", "reason": None},
                {"kind": "prediction", "text": "REX-2026-04 có nguy cơ trễ hạn.", "project_code": "REX-2026-04", "reason": "Deliverable quan trọng đang at_risk."},
            ],
            "referenced_projects": [
                {"code": "REX-2026-01", "reason": "Milestone quá hạn 38 ngày", "severity": "high"},
                {"code": "REX-2026-02", "reason": "Milestone quá hạn 32 ngày", "severity": "high"},
                {"code": "REX-2026-03", "reason": "Thiếu báo cáo tiến độ", "severity": "medium"},
                {"code": "REX-2026-04", "reason": "Deliverable at_risk", "severity": "medium"},
            ],
            "sources": [{"project_code": "REX-2026-01", "record_ref": "Milestones"}],
            "insufficient_data": None,
            "calculation_notes": ["Kiểm tra trạng thái In Progress"],
            "draft_report": None,
        }),
        # 2. g-budget-01
        tool_reply("analyze_budget", {"faculty": None}),
        _reply({
            "intent": "budget_analysis",
            "headline": "Tổng phê duyệt 4530000000 VNĐ, đã giải ngân 2450000000 VNĐ (54%)",
            "findings": [
                {"kind": "fact", "text": "REX-2026-01 có đợt giải ngân 200000000 VNĐ bị gắn cờ thiếu hóa đơn VAT.", "project_code": "REX-2026-01", "reason": None},
            ],
            "referenced_projects": [{"code": "REX-2026-01", "reason": "Đợt 2 thiếu hóa đơn VAT", "severity": "high"}],
            "sources": [{"project_code": "REX-2026-01", "record_ref": "Disbursements"}],
            "insufficient_data": None,
            "calculation_notes": ["Tính tổng theo các đợt disbursed và flagged"],
            "draft_report": None,
        }),
        # 3. g-budget-02
        tool_reply("analyze_budget", {"faculty": "Kỹ thuật"}),
        _reply({
            "intent": "budget_analysis",
            "headline": "Viện Kỹ thuật & KHMT đã giải ngân 1450000000 / 2590000000 VNĐ (56%)",
            "findings": [
                {"kind": "fact", "text": "REX-2026-01 có đợt 2 bị gắn cờ thiếu chứng từ.", "project_code": "REX-2026-01", "reason": None},
            ],
            "referenced_projects": [{"code": "REX-2026-01", "reason": "Thiếu hóa đơn VAT", "severity": "high"}],
            "sources": [{"project_code": "REX-2026-01", "record_ref": "Disbursements"}],
            "insufficient_data": None,
            "calculation_notes": ["Lọc theo Viện Kỹ thuật & KHMT"],
            "draft_report": None,
        }),
        # 4. g-overview-01
        tool_reply("get_portfolio_overview", {}),
        _reply({
            "intent": "general_overview",
            "headline": "Danh mục hiện có 8 đề tài (5 đang thực hiện), tổng ngân sách 4530000000 VNĐ",
            "findings": [
                {"kind": "fact", "text": "Toàn trường có 8 đề tài trên 4 Viện.", "project_code": None, "reason": None},
            ],
            "referenced_projects": [{"code": "REX-2026-01", "reason": "Đề tài trọng điểm", "severity": "info"}],
            "sources": [{"project_code": "REX-2026-01", "record_ref": "Portfolio"}],
            "insufficient_data": None,
            "calculation_notes": ["Tổng hợp toàn danh mục"],
            "draft_report": None,
        }),
        # 5. g-detail-01
        tool_reply("get_project_detail", {"project_code": "REX-2026-01"}),
        _reply({
            "intent": "project_detail",
            "headline": "REX-2026-01 có ngân sách 850000000 VNĐ và M2 quá hạn 38 ngày",
            "findings": [
                {"kind": "fact", "text": "Milestone M2 quá hạn 38 ngày.", "project_code": "REX-2026-01", "reason": None},
            ],
            "referenced_projects": [{"code": "REX-2026-01", "reason": "Quá hạn 38 ngày", "severity": "high"}],
            "sources": [{"project_code": "REX-2026-01", "record_ref": "Milestones"}],
            "insufficient_data": None,
            "calculation_notes": ["Tra cứu chi tiết REX-2026-01"],
            "draft_report": None,
        }),
        # 6. g-status-01
        tool_reply("list_projects", {"faculty": None, "status": "Under Review", "domain": None, "year": None}),
        _reply({
            "intent": "general_overview",
            "headline": "Có 1 đề tài đang ở trạng thái Under Review: REX-2026-05",
            "findings": [
                {"kind": "fact", "text": "REX-2026-05 đang chờ thẩm định.", "project_code": "REX-2026-05", "reason": None},
            ],
            "referenced_projects": [{"code": "REX-2026-05", "reason": "Trạng thái Under Review", "severity": "info"}],
            "sources": [{"project_code": "REX-2026-05", "record_ref": "Status"}],
            "insufficient_data": None,
            "calculation_notes": ["Lọc status = Under Review"],
            "draft_report": None,
        }),
        # 7. g-report-01
        tool_reply("find_at_risk_projects", {"overdue_days_threshold": 30}),
        _reply({
            "intent": "report_draft",
            "headline": "Bản nháp báo cáo rủi ro danh mục Q4/2026",
            "findings": [
                {"kind": "fact", "text": "Tổng hợp 4 đề tài cần lưu ý trong quý.", "project_code": "REX-2026-01", "reason": None},
            ],
            "referenced_projects": [
                {"code": "REX-2026-01", "reason": "Quá hạn M2", "severity": "high"},
                {"code": "REX-2026-02", "reason": "Quá hạn M3", "severity": "high"},
                {"code": "REX-2026-03", "reason": "Thiếu báo cáo", "severity": "medium"},
                {"code": "REX-2026-04", "reason": "Deliverable at_risk", "severity": "medium"},
            ],
            "sources": [{"project_code": "REX-2026-01", "record_ref": "Milestones"}],
            "insufficient_data": None,
            "calculation_notes": ["Tổng hợp rủi ro Q4/2026"],
            "draft_report": {
                "title": "Báo cáo rủi ro Q4/2026",
                "markdown": "# Báo cáo rủi ro Q4/2026\n\nGồm REX-2026-01, REX-2026-02, REX-2026-03, REX-2026-04.",
            },
        }),
        # 8. g-insufficient-01
        _reply({
            "intent": "insufficient_data",
            "headline": "Dữ liệu chưa đủ để kết luận về chỉ số Scopus và ngân sách 2028",
            "findings": [],
            "referenced_projects": [],
            "sources": [],
            "insufficient_data": {
                "missing_items": ["Dữ liệu trích dẫn Scopus/WoS", "Dự toán ngân sách năm 2028"],
                "explanation": "Chưa tích hợp vào Phase 1.",
            },
            "calculation_notes": [],
            "draft_report": None,
        }),
        # 9. g-leadership-01
        tool_reply("find_at_risk_projects", {"overdue_days_threshold": 30}),
        _reply({
            "intent": "risk_summary",
            "headline": "4 đề tài đang có cảnh báo tiến độ",
            "findings": [
                {"kind": "fact", "text": "REX-2026-01, REX-2026-02, REX-2026-03, REX-2026-04 cần theo dõi.", "project_code": "REX-2026-01", "reason": None},
            ],
            "referenced_projects": [
                {"code": "REX-2026-01", "reason": "Quá hạn", "severity": "high"},
                {"code": "REX-2026-02", "reason": "Quá hạn", "severity": "high"},
                {"code": "REX-2026-03", "reason": "Thiếu báo cáo", "severity": "medium"},
                {"code": "REX-2026-04", "reason": "At risk", "severity": "medium"},
            ],
            "sources": [{"project_code": "REX-2026-01", "record_ref": "Milestones"}],
            "insufficient_data": None,
            "calculation_notes": ["Kiểm tra In Progress"],
            "draft_report": None,
        }),
    ]

    llm = FakeLLM(replies=scripted_replies)
    agent = PortfolioAgent(no_llm_judge_settings, portfolio, llm, store)
    cases = load_golden_dataset()
    report = run_golden_eval(agent, cases)

    assert report["total"] == 12
    assert report["failed"] == 0, json.dumps(report, ensure_ascii=False, indent=2)
    assert report["pass_rate"] == 1.0
