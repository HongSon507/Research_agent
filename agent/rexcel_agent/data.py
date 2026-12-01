"""Nạp dữ liệu mẫu và lọc theo quyền truy cập của người hỏi (FR-51)."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROLES = ("research_office", "pi", "member", "leadership", "admin")
# Khớp canAccessAiAgent() trong mockup/src/context/RexcelContext.tsx
AI_AGENT_ROLES = ("research_office", "leadership")
# Học hàm/học vị đứng trước tên: "PGS.TS. ", "ThS. ", "KS. ", "DS. "...
_TITLE_PREFIX_RE = re.compile(r"^(?:[A-Za-zĐđ]{1,4}\.)+\s*")


class DataError(RuntimeError):
    """File dữ liệu thiếu hoặc sai cấu trúc."""


@dataclass(frozen=True)
class Portfolio:
    users: tuple[dict[str, Any], ...]
    projects: tuple[dict[str, Any], ...]

    def find_user(self, user_id: str | None, role: str) -> dict[str, Any] | None:
        if user_id:
            return next((u for u in self.users if u.get("id") == user_id), None)
        return next((u for u in self.users if u.get("role") == role and u.get("active")), None)

    def person_names(self) -> list[str]:
        """Họ tên cần che, gồm cả dạng có học hàm ("PGS.TS. Trần Quốc Bảo") và không ("Trần Quốc Bảo")."""
        names = {u["name"] for u in self.users if u.get("name")}
        for p in self.projects:
            if p.get("piName"):
                names.add(p["piName"])
            names.update(m for m in p.get("members", []) if m)
        bare = {_TITLE_PREFIX_RE.sub("", n).strip() for n in names}
        names |= {b for b in bare if len(b.split()) >= 2}
        return sorted(names, key=len, reverse=True)


def load_portfolio(path: Path) -> Portfolio:
    if not path.exists():
        raise DataError(
            f"Không thấy file dữ liệu {path}. Chạy: node agent/scripts/export_mock_data.mjs"
        )
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise DataError(f"File dữ liệu {path} không phải JSON hợp lệ: {exc}") from exc
    if not isinstance(raw.get("projects"), list) or not isinstance(raw.get("users"), list):
        raise DataError(f"File dữ liệu {path} phải có 2 mảng 'users' và 'projects'")
    return Portfolio(users=tuple(raw["users"]), projects=tuple(raw["projects"]))


def visible_projects(
    portfolio: Portfolio, role: str, user: dict[str, Any] | None
) -> list[dict[str, Any]]:
    """Cùng quy tắc với getVisibleProjectsForUser() ở mockup."""
    if role in ("research_office", "leadership", "admin"):
        return list(portfolio.projects)
    if user is None:
        return []
    name, uid = user.get("name"), user.get("id")
    if role == "pi":
        return [
            p for p in portfolio.projects if p.get("piId") == uid or name in p.get("members", [])
        ]
    return [p for p in portfolio.projects if name in p.get("members", [])]


def disbursed_total(project: dict[str, Any]) -> int:
    """Giống getDisbursedTotal(): cộng các đợt đã giải ngân hoặc bị gắn cờ."""
    return sum(
        int(d.get("amount", 0))
        for d in project.get("disbursements", [])
        if d.get("status") in ("disbursed", "flagged")
    )
