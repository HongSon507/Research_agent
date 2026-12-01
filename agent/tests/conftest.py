from __future__ import annotations

import json
from dataclasses import replace
from typing import Any

import pytest

from rexcel_agent.config import Settings, load_settings
from rexcel_agent.data import Portfolio, load_portfolio
from rexcel_agent.feedback import FeedbackStore
from rexcel_agent.llm import LLMReply, ToolCall


class FakeLLM:
    """LLM giả: trả lần lượt các reply đã soạn sẵn, ghi lại mọi request để kiểm tra."""

    def __init__(self, replies: list[LLMReply]) -> None:
        self._replies = list(replies)
        self.requests: list[dict[str, Any]] = []

    def complete(self, **kwargs: Any) -> LLMReply:
        self.requests.append(kwargs)
        return self._replies.pop(0)

    def sent_text(self) -> str:
        """Toàn bộ nội dung đã gửi cho LLM (để kiểm tra PII không bị lọt)."""
        return json.dumps([r["messages"] for r in self.requests], ensure_ascii=False)


def tool_reply(name: str, arguments: dict[str, Any], call_id: str = "call_1") -> LLMReply:
    return LLMReply(
        content=None,
        tool_calls=(ToolCall(id=call_id, name=name, arguments=json.dumps(arguments)),),
        finish_reason="tool_calls",
    )


def answer_reply(**overrides: Any) -> LLMReply:
    answer = {
        "intent": "risk_summary",
        "headline": "Tôi tìm thấy 4 đề tài cần được chú ý",
        "message": "Tôi tìm thấy 4 đề tài cần được chú ý, trong đó REX-2026-01 có milestone quá hạn.",
        "findings": [
            {"kind": "fact", "text": "REX-2026-01 có milestone quá hạn.", "project_code": "REX-2026-01", "reason": None},
            {
                "kind": "prediction",
                "text": "REX-2026-01 có nguy cơ trễ hạn quý này.",
                "project_code": "REX-2026-01",
                "reason": "Milestone đã quá hạn trên 30 ngày.",
            },
        ],
        "referenced_projects": [{"code": "REX-2026-01", "reason": "Milestone quá hạn", "severity": "high"}],
        "sources": [{"project_code": "REX-2026-01", "record_ref": "Milestones"}],
        "insufficient_data": None,
        "calculation_notes": ["Lọc đề tài In Progress"],
        "draft_report": None,
    }
    answer.update(overrides)
    return LLMReply(content=json.dumps(answer, ensure_ascii=False), tool_calls=(), finish_reason="stop")


@pytest.fixture
def portfolio() -> Portfolio:
    return load_portfolio(load_settings().data_file)


@pytest.fixture
def settings(tmp_path) -> Settings:
    return replace(
        load_settings(),
        openai_api_key="sk-test-key",
        agent_model="gpt-4o-mini",
        feedback_dir=tmp_path / "runtime",
        max_revisions=1,
    )


@pytest.fixture
def store(settings: Settings) -> FeedbackStore:
    return FeedbackStore(settings.feedback_dir)
