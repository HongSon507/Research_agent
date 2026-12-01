"""Guardrail đầu vào: chặn yêu cầu bắt AI thực hiện thao tác quan trọng (FR-52).

Việc chặn chạy bằng code trước khi gọi LLM, nên không phụ thuộc vào việc LLM có nghe lời hay không.
"""

from __future__ import annotations

import re
import unicodedata

# Viết không dấu để khớp cả câu gõ có dấu lẫn không dấu.
_ACTION_PATTERNS = [
    (r"\b(phe duyet|duyet|approve)\b.*\b(de tai|du an|ho so|project)\b", "phê duyệt đề tài"),
    (r"\b(tu choi|reject)\b.*\b(de tai|du an|ho so|project)\b", "từ chối đề tài"),
    (r"\b(doi|thay doi|sua|tang|giam|cap nhat|dieu chinh)\b.*\b(ngan sach|kinh phi|budget)\b", "thay đổi ngân sách"),
    (r"\b(dong|ket thuc|close|huy)\b.*\b(de tai|du an|project)\b", "đóng dự án"),
    (r"\b(giai ngan|chuyen tien|disburse)\b\s*(ngay|luon|cho)\b", "giải ngân"),
    (r"\b(xoa|delete)\b.*\b(de tai|du an|nguoi dung|tai khoan)\b", "xóa dữ liệu"),
]
_QUESTION_HINTS = ("bao nhieu", "nhung", "nao", "co nen", "tinh hinh", "tong hop", "phan tich", "?")


def _fold(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower()).replace("đ", "d")
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


def detect_forbidden_action(query: str) -> str | None:
    """Trả về tên thao tác bị cấm nếu câu là MỆNH LỆNH thực hiện thao tác đó, ngược lại None.

    Câu hỏi phân tích như "những đề tài nào cần điều chỉnh ngân sách?" vẫn được phép.
    """
    folded = _fold(query)
    if any(hint in folded for hint in _QUESTION_HINTS):
        return None
    for pattern, label in _ACTION_PATTERNS:
        if re.search(pattern, folded):
            return label
    return None
