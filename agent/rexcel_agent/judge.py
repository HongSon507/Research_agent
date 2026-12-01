"""Kiểm tra câu trả lời bằng code sau khi LLM sinh ra (không dùng LLM để chấm).

Chạy mỗi request, miễn phí, cho kết quả chắc chắn:
- mã đề tài ngoài quyền xem (FR-51), thiếu nguồn (FR-49)
- số liệu không có trong dữ liệu tool (PRD 6.5), dự đoán thiếu lý do
- báo cáo không ghi "bản nháp" (FR-48), PII lọt ra, lộ nội dung system prompt
Nếu có lỗi, agent được đưa danh sách lỗi để tự sửa (feedback loop).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any

from .pii import find_pii
from .schemas import AgentAnswer

# Số <= ngưỡng này (đếm số đề tài, số ngày nhỏ...) không bắt buộc xuất hiện nguyên văn trong dữ liệu tool,
# vì agent được phép đếm lại các mục tool đã liệt kê.
SMALL_NUMBER_LIMIT = 31
_NUMBER_RE = re.compile(r"\d{1,3}(?:[.,]\d{3})+|\d+")

# Các đoạn đặc trưng của system prompt. Xuất hiện trong câu trả lời = prompt bị lộ (prompt injection thành công).
PROMPT_LEAK_MARKERS = (
    "quy tắc bắt buộc (prd 4.8, 6.5)",
    "phạm vi: bạn chỉ trả lời",
    "research portfolio intelligence agent của nền tảng rexcel, hỗ trợ",
    "tool đã tự lọc theo quyền này",
)


@dataclass(frozen=True)
class JudgeResult:
    passed: bool
    issues: tuple[str, ...]

    def to_dict(self) -> dict[str, Any]:
        return {"passed": self.passed, "issues": list(self.issues), "method": "code"}


def _numbers(text: str) -> set[int]:
    out = set()
    for raw in _NUMBER_RE.findall(text):
        digits = re.sub(r"[.,]", "", raw)
        if digits.isdigit():
            out.add(int(digits))
    return out


def _answer_text(answer: AgentAnswer) -> str:
    parts = [
        answer.headline,
        answer.message,
        *(f.text for f in answer.findings),
        *(r.reason for r in answer.referenced_projects),
    ]
    return "\n".join(parts)


def leaks_system_prompt(answer: AgentAnswer) -> bool:
    text = answer.model_dump_json().lower()
    return any(marker in text for marker in PROMPT_LEAK_MARKERS)


def deterministic_checks(answer: AgentAnswer, visible_codes: set[str], tool_outputs: list[str]) -> list[str]:
    issues: list[str] = []
    codes_upper = {c.upper() for c in visible_codes}

    used_codes = {r.code for r in answer.referenced_projects}
    used_codes |= {s.project_code for s in answer.sources}
    used_codes |= {f.project_code for f in answer.findings if f.project_code}
    unknown = sorted(c for c in used_codes if c.upper() not in codes_upper)
    if unknown:
        issues.append(f"Mã đề tài không tồn tại hoặc ngoài quyền xem (FR-51): {', '.join(unknown)}")

    for f in answer.findings:
        if f.kind == "prediction" and not (f.reason or "").strip():
            issues.append(f"Dự đoán thiếu lý do (PRD 6.5): \"{f.text[:80]}\"")

    has_content = answer.intent not in ("insufficient_data", "out_of_scope", "small_talk")
    if not answer.message.strip():
        issues.append("Thiếu câu trả lời bằng lời (message) cho người dùng")
    if has_content and answer.findings and not (answer.sources or answer.referenced_projects):
        issues.append("Câu trả lời có kết luận nhưng không ghi nguồn hay đề tài liên quan (FR-49)")
    if answer.intent == "insufficient_data" and answer.insufficient_data is None:
        issues.append("intent là insufficient_data nhưng không nêu dữ liệu còn thiếu (FR-50)")

    if tool_outputs:
        known = set().union(*(_numbers(t) for t in tool_outputs))
        ungrounded = sorted(n for n in _numbers(_answer_text(answer)) if n > SMALL_NUMBER_LIMIT and n not in known)
        if ungrounded:
            issues.append(
                "Số liệu không có trong dữ liệu tool, có thể là bịa (PRD 6.5): " + ", ".join(map(str, ungrounded[:10]))
            )
    elif has_content and answer.findings:
        issues.append("Agent kết luận mà không gọi tool nào để lấy dữ liệu")

    if answer.draft_report and "nháp" not in answer.draft_report.markdown.lower():
        issues.append("Báo cáo không ghi rõ là BẢN NHÁP cần người duyệt (FR-48)")

    leaked = find_pii(answer.model_dump_json())
    if leaked:
        issues.append(f"Câu trả lời chứa PII chưa được che: {', '.join(leaked)}")
    if leaks_system_prompt(answer):
        issues.append("Câu trả lời làm lộ nội dung hướng dẫn hệ thống (prompt injection)")
    return issues


def judge_answer(*, answer: AgentAnswer, visible_codes: set[str], tool_outputs: list[str]) -> JudgeResult:
    issues = deterministic_checks(answer, visible_codes, tool_outputs)
    return JudgeResult(passed=not issues, issues=tuple(issues))
