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
    "general_overview",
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
    findings: list[Finding]
    referenced_projects: list[ReferencedProject]
    sources: list[SourceRecord]
    insufficient_data: InsufficientData | None
    calculation_notes: list[str]
    draft_report: DraftReport | None = Field(
        description="Chỉ tạo khi người dùng yêu cầu báo cáo. Luôn là bản nháp cần người duyệt (FR-48)."
    )


class JudgeScores(_Strict):
    groundedness: int = Field(description="1-5: mọi số liệu và sự kiện đều có trong dữ liệu tool")
    citation: int = Field(description="1-5: có nguồn và đề tài liên quan để kiểm tra (FR-49)")
    fact_vs_prediction: int = Field(description="1-5: tách bạch sự kiện và dự đoán có lý do (6.5)")
    data_sufficiency: int = Field(description="1-5: báo thiếu dữ liệu đúng lúc, không bịa (FR-50)")
    relevance: int = Field(description="1-5: trả lời đúng câu hỏi")


class JudgeVerdict(_Strict):
    scores: JudgeScores
    issues: list[str] = Field(description="Các lỗi cụ thể cần sửa, rỗng nếu không có")
    verdict: Literal["pass", "fail"]


def strict_json_schema(model: type[BaseModel]) -> dict[str, Any]:
    """Chuyển schema pydantic sang dạng strict của OpenAI Structured Outputs.

    Strict mode yêu cầu: mọi object có additionalProperties=false, mọi field nằm trong
    required (field tùy chọn biểu diễn bằng null), và không có từ khóa default.
    """
    schema = copy.deepcopy(model.model_json_schema())

    def walk(node: Any) -> None:
        if isinstance(node, dict):
            node.pop("default", None)
            node.pop("title", None)
            if node.get("type") == "object" and "properties" in node:
                node["additionalProperties"] = False
                node["required"] = list(node["properties"].keys())
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(schema)
    return schema
