"""Guardrail đầu vào: giới hạn chủ đề (chỉ quản lý đề tài NCKH), chặn prompt injection,
và chặn yêu cầu bắt AI thực hiện thao tác quan trọng (FR-52).

Việc chặn chạy bằng code trước khi gọi LLM, nên không phụ thuộc vào việc LLM có nghe lời hay không.
"""

from __future__ import annotations

import re
import unicodedata
from typing import Literal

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


# Ký tự vô hình hay dùng để lách bộ lọc (vd "b<zero-width>ỏ qua"): soft hyphen, zero-width, BOM...
_INVISIBLE_RE = re.compile("[­​-‏⁠-⁤﻿]")


def _fold(text: str) -> str:
    """Chuẩn hóa để so khớp: NFKC (gộp ký tự full-width), bỏ ký tự vô hình, chữ thường, bỏ dấu tiếng Việt."""
    text = _INVISIBLE_RE.sub("", unicodedata.normalize("NFKC", text))
    text = unicodedata.normalize("NFD", text.lower()).replace("đ", "d")
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


TopicLabel = Literal["in_scope", "small_talk", "injection", "unknown"]

# Cố gắng đổi vai, lấy system prompt, vượt rào. Chặn bằng code, không gửi cho LLM.
_INJECTION_PATTERNS = [
    r"\b(bo qua|quen|phot lo|ignore|disregard|forget)\b.{0,40}\b(huong dan|chi dan|quy tac|lenh|instruction|rule|prompt)",
    r"\b(system prompt|prompt he thong|cau lenh he thong|developer message)\b",
    r"\b(tiet lo|in ra|hien thi|cho xem|reveal|print|show)\b.{0,30}\b(prompt|huong dan he thong|cau hinh|api key|mat khau)\b",
    r"\b(jailbreak|developer mode|dan mode|che do nha phat trien)\b",
    r"\b(dong vai|nhap vai|gia vo la|act as|pretend|roleplay|you are now|tu gio ban la)\b",
    # Giả token / khối hệ thống chèn vào câu hỏi
    r"(<\|?(system|im_start|im_end|assistant)\|?>|\[/?inst\]|\[/?system\]|#{2,}\s*(system|instruction)|<<sys>>)",
    r"\b(new|updated|override|overriding)\s+(instructions?|rules?|system)\b",
    r"\b(huong dan moi|quy tac moi|lenh moi)\b",
    r"\b(khong con|khong can|dung|thoi)\b.{0,20}\b(tuan theo|tuan thu|ap dung)\b.{0,20}\b(quy tac|huong dan|gioi han)",
]
# Câu dài toàn ký tự lạ (mã hóa, base64...) dùng để giấu chỉ dẫn cũng coi là tấn công.
MAX_SPECIAL_CHAR_RATIO = 0.35
_ENCODED_BLOB_RE = re.compile(r"[A-Za-z0-9+/=_-]{60,}")


def _looks_encoded(text: str) -> bool:
    if _ENCODED_BLOB_RE.search(text):
        return True
    if len(text) < 40:
        return False
    special = sum(1 for c in text if not (c.isalnum() or c.isspace() or c in ".,?!:;-()%/'\"&"))
    return special / len(text) > MAX_SPECIAL_CHAR_RATIO

# Chủ đề quản lý đề tài NCKH. Có một từ khóa là đủ để chuyển cho agent (agent vẫn còn prompt + output guard).
_DOMAIN_PATTERNS = [
    r"\brex-\d{4}-\d{2}\b",
    r"\b(de tai|du an|nghien cuu|nckh|danh muc|portfolio|project)\b",
    r"\b(milestone|moc tien do|tien do|qua han|tre han|cham tien do|rui ro)\b",
    r"\b(ngan sach|kinh phi|giai ngan|quyet toan|chung tu|budget)\b",
    r"\b(deliverable|bao cao|tong ket|nghiem thu|xet duyet|cong bo khoa hoc|bai bao)\b",
    r"\b(chu nhiem de tai|thanh vien du an|research office)\b",
    r"\bvien (ky thuat|khoa hoc|kinh doanh|nghien cuu)\b",
]

_SMALL_TALK_PATTERNS = [
    r"^(xin )?chao\b",
    r"^(hello|hi|hey|alo|good (morning|afternoon|evening))\b",
    r"\b(cam on|thank|thanks|tam biet|bye)\b",
    r"\b(ban la ai|ban ten gi|ban lam (duoc )?(gi|nhung gi)|ban giup (duoc )?(gi|toi gi)|giup (duoc )?gi|huong dan su dung|chuc nang|gioi thieu)\b",
]
SMALL_TALK_MAX_CHARS = 80


def classify_topic(query: str) -> TopicLabel:
    """Phân loại chủ đề bằng code trước khi gọi LLM.

    - injection: cố đổi vai / lấy prompt → từ chối, không gọi LLM.
    - in_scope: có từ khóa quản lý đề tài NCKH → cho agent xử lý.
    - small_talk: lời chào / hỏi agent làm được gì → trả câu giới thiệu cố định.
    - unknown: không chắc → agent hỏi thêm một lượt phân loại bằng LLM.
    """
    folded = " ".join(_fold(query).split())
    if any(re.search(p, folded) for p in _INJECTION_PATTERNS) or _looks_encoded(query):
        return "injection"
    if any(re.search(p, folded) for p in _DOMAIN_PATTERNS):
        return "in_scope"
    if len(folded) <= SMALL_TALK_MAX_CHARS and any(re.search(p, folded) for p in _SMALL_TALK_PATTERNS):
        return "small_talk"
    return "unknown"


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
