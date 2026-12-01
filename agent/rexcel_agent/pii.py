"""Guardrail che PII trước khi gửi dữ liệu cho LLM bên ngoài.

PII được thay bằng token có thể hoàn nguyên, ví dụ [EMAIL_1], [PERSON_2]. Cùng một
giá trị luôn nhận cùng một token trong một request, nên LLM vẫn suy luận được
("[PERSON_1] là PI của 2 đề tài") mà không thấy dữ liệu thật. Sau khi có câu trả
lời, server có thể đổi token về giá trị gốc cho người dùng đã có quyền xem.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
# Số di động/cố định VN: 0xxxxxxxxx hoặc +84xxxxxxxxx, cho phép dấu cách/chấm/gạch.
PHONE_RE = re.compile(r"(?<![\w])(?:\+84|0)(?:[\s.-]?\d){9,10}(?![\w])")
# CCCD/CMND chỉ che khi có từ khóa đi kèm, tránh nhầm với số tiền VNĐ.
NATIONAL_ID_RE = re.compile(
    r"(?i)(CCCD|CMND|căn cước|chứng minh nhân dân)(\s*(?:số|:)?\s*)(\d{9}|\d{12})\b"
)
BANK_ACCOUNT_RE = re.compile(r"(?i)(số tài khoản|STK)(\s*(?:số|:)?\s*)(\d{6,16})\b")
TOKEN_RE = re.compile(r"\[(EMAIL|PHONE|NATIONAL_ID|BANK_ACCOUNT|PERSON)_\d+\]")


@dataclass
class PiiMasker:
    """Bộ che PII theo từng request. Không dùng chung giữa các request."""

    person_names: list[str] = field(default_factory=list)
    mask_names: bool = True
    _value_to_token: dict[str, str] = field(default_factory=dict)
    _token_to_value: dict[str, str] = field(default_factory=dict)
    _counters: dict[str, int] = field(default_factory=dict)

    @property
    def mapping(self) -> dict[str, str]:
        return dict(self._token_to_value)

    def _token_for(self, kind: str, value: str) -> str:
        key = f"{kind}:{value}"
        if key not in self._value_to_token:
            self._counters[kind] = self._counters.get(kind, 0) + 1
            token = f"[{kind}_{self._counters[kind]}]"
            self._value_to_token[key] = token
            self._token_to_value[token] = value
        return self._value_to_token[key]

    def mask(self, text: str) -> str:
        if not text:
            return text
        out = EMAIL_RE.sub(lambda m: self._token_for("EMAIL", m.group(0)), text)
        out = NATIONAL_ID_RE.sub(
            lambda m: m.group(1) + m.group(2) + self._token_for("NATIONAL_ID", m.group(3)), out
        )
        out = BANK_ACCOUNT_RE.sub(
            lambda m: m.group(1) + m.group(2) + self._token_for("BANK_ACCOUNT", m.group(3)), out
        )
        out = PHONE_RE.sub(lambda m: self._token_for("PHONE", m.group(0)), out)
        if self.mask_names:
            # Tên dài trước để "Nguyễn Văn An" không bị che một phần bởi "Văn An".
            for name in sorted(self.person_names, key=len, reverse=True):
                if name and name in out:
                    out = out.replace(name, self._token_for("PERSON", name))
        return out

    def unmask(self, text: str) -> str:
        if not text:
            return text
        return TOKEN_RE.sub(lambda m: self._token_to_value.get(m.group(0), m.group(0)), text)


def find_pii(text: str) -> list[str]:
    """Liệt kê loại PII còn sót trong văn bản (dùng cho judge/kiểm thử)."""
    kinds = []
    if EMAIL_RE.search(text):
        kinds.append("EMAIL")
    if PHONE_RE.search(text):
        kinds.append("PHONE")
    if NATIONAL_ID_RE.search(text):
        kinds.append("NATIONAL_ID")
    if BANK_ACCOUNT_RE.search(text):
        kinds.append("BANK_ACCOUNT")
    return kinds
