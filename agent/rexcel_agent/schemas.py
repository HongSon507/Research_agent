"""Output format của agent: schema JSON cố định mà LLM bắt buộc phải trả về.

Schema này bám theo AgentResponsePayload ở mockup/src/lib/aiAgentEngine.ts để UI dùng lại được.
"""

from __future__ import annotations

import copy
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

Intent = Literal[
    "risk_summary",
    "budget_analysis",
    "faculty_summary",
    "project_detail",
    "report_draft",
    "general_overview",
    "small_talk",
    "insufficient_data",
    "out_of_scope",
]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Finding(_Strict):
    kind: Literal["fact", "prediction"] = Field(
        description="fact = sự kiện đã xảy ra trong dữ liệu; prediction = dự đoán / đánh giá rủi ro"
    )
    text: str
    project_code: str | None = Field(description="Mã đề tài liên quan, null nếu là nhận định chung")
    reason: str | None = Field(
        description="Bắt buộc với prediction: lý do dựa trên dữ liệu. Null với fact."
    )


class ReferencedProject(_Strict):
    code: str
    reason: str
    severity: Literal["high", "medium", "info"]


class SourceRecord(_Strict):
    project_code: str
    record_ref: str = Field(description="Bản ghi đã dùng, ví dụ 'Milestone M2', 'Đợt giải ngân 2'")


class InsufficientData(_Strict):
    missing_items: list[str]
    explanation: str


class DraftReport(_Strict):
    title: str
    markdown: str


class AgentAnswer(_Strict):
    intent: Intent
    headline: str
    # Mặc định "" chỉ để dữ liệu cũ/fixture validate được; schema strict gửi OpenAI vẫn bắt buộc trường này.
    message: str = Field(
        default="",
        description=(
            "Câu trả lời bằng lời, 2-6 câu, luôn bắt buộc. Câu hỏi dữ liệu: tóm tắt kết quả đã truy xuất "
            "(vd 'Tôi tìm thấy 4 đề tài cần chú ý: 2 đề tài có milestone chậm ≥30 ngày...'). "
            "Lời chào / hỏi chung: chào lại, giới thiệu ngắn agent làm được gì và gợi ý 2-3 câu hỏi."
        )
    )
    findings: list[Finding]
    referenced_projects: list[ReferencedProject]
    sources: list[SourceRecord]
    insufficient_data: InsufficientData | None
    calculation_notes: list[str]
    draft_report: DraftReport | None = Field(
        description="Chỉ tạo khi người dùng yêu cầu báo cáo. Luôn là bản nháp cần người duyệt (FR-48)."
    )


class TopicVerdict(_Strict):
    label: Literal["in_scope", "small_talk", "out_of_scope"]


def strict_json_schema(model: type[BaseModel]) -> dict[str, Any]:
    """Chuyển schema pydantic sang dạng strict của OpenAI Structured Outputs.

    Strict mode yêu cầu: mọi object có additionalProperties=false, mọi field nằm trong
    required (field tùy chọn biểu diễn bằng null), và không có từ khóa default.
    """
    schema = copy.deepcopy(model.model_json_schema())

    def walk(node: Any) -> None:
        if isinstance(node, list):
            for item in node:
                walk(item)
            return
        if not isinstance(node, dict):
            return
        # Chỉ xóa từ khóa schema; không đụng tới field trùng tên (vd. DraftReport.title).
        node.pop("default", None)
        node.pop("title", None)
        if node.get("type") == "object" and "properties" in node:
            node["additionalProperties"] = False
            node["required"] = list(node["properties"].keys())
        for key, value in node.items():
            if key in ("properties", "$defs"):
                for sub_schema in value.values():
                    walk(sub_schema)
            else:
                walk(value)

    walk(schema)
    return schema
