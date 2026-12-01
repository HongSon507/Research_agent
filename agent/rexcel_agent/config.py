"""Đọc cấu hình agent từ biến môi trường (file .env ở thư mục gốc repo)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parents[2]
AGENT_ROOT = REPO_ROOT / "agent"

ALL_TOOLS = (
    "get_portfolio_overview",
    "list_projects",
    "get_project_detail",
    "find_at_risk_projects",
    "analyze_budget",
)
OUTPUT_FORMATS = ("json", "markdown")


class ConfigError(ValueError):
    """Cấu hình .env thiếu hoặc sai."""


def _bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def _int(name: str, default: int, minimum: int = 0) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} phải là số nguyên, nhận được '{raw}'") from exc
    if value < minimum:
        raise ConfigError(f"{name} phải >= {minimum}, nhận được {value}")
    return value


def _float(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return float(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} phải là số, nhận được '{raw}'") from exc


def _path(name: str, default: Path) -> Path:
    raw = os.getenv(name)
    if not raw:
        return default
    path = Path(raw)
    return path if path.is_absolute() else REPO_ROOT / path


@dataclass(frozen=True)
class Settings:
    openai_api_key: str
    openai_base_url: str | None
    agent_model: str
    agent_temperature: float
    agent_max_tool_steps: int
    enabled_tools: tuple[str, ...]
    output_format: str
    judge_enabled: bool
    judge_model: str
    judge_min_score: float
    max_revisions: int
    pii_mask_enabled: bool
    pii_mask_names: bool
    pii_unmask_output: bool
    feedback_dir: Path
    feedback_inject_limit: int
    data_file: Path
    cors_origins: tuple[str, ...] = field(default_factory=tuple)

    @property
    def has_api_key(self) -> bool:
        return bool(self.openai_api_key) and not self.openai_api_key.startswith("sk-your")

    def require_api_key(self) -> None:
        if not self.has_api_key:
            raise ConfigError(
                "Chưa có OPENAI_API_KEY. Mở file .env ở thư mục gốc và điền key của bạn."
            )


def load_settings(env_file: Path | None = None) -> Settings:
    load_dotenv(env_file or REPO_ROOT / ".env", override=False)

    tools_raw = os.getenv("AGENT_ENABLED_TOOLS", "all").strip()
    if tools_raw.lower() in ("", "all"):
        enabled = ALL_TOOLS
    else:
        enabled = tuple(t.strip() for t in tools_raw.split(",") if t.strip())
        unknown = [t for t in enabled if t not in ALL_TOOLS]
        if unknown:
            raise ConfigError(
                f"AGENT_ENABLED_TOOLS có tool không tồn tại: {unknown}. Hợp lệ: {list(ALL_TOOLS)}"
            )

    output_format = os.getenv("AGENT_OUTPUT_FORMAT", "json").strip().lower()
    if output_format not in OUTPUT_FORMATS:
        raise ConfigError(f"AGENT_OUTPUT_FORMAT phải là một trong {OUTPUT_FORMATS}")

    model = os.getenv("AGENT_MODEL", "gpt-4o-mini").strip()
    origins = os.getenv("AGENT_CORS_ORIGINS", "http://localhost:3000")

    return Settings(
        openai_api_key=os.getenv("OPENAI_API_KEY", "").strip(),
        openai_base_url=os.getenv("OPENAI_BASE_URL", "").strip() or None,
        agent_model=model,
        agent_temperature=_float("AGENT_TEMPERATURE", 0.1),
        agent_max_tool_steps=_int("AGENT_MAX_TOOL_STEPS", 6, minimum=1),
        enabled_tools=enabled,
        output_format=output_format,
        judge_enabled=_bool("JUDGE_ENABLED", True),
        judge_model=os.getenv("JUDGE_MODEL", "").strip() or model,
        judge_min_score=_float("JUDGE_MIN_SCORE", 4.0),
        max_revisions=_int("AGENT_MAX_REVISIONS", 1),
        pii_mask_enabled=_bool("PII_MASK_ENABLED", True),
        pii_mask_names=_bool("PII_MASK_NAMES", True),
        pii_unmask_output=_bool("PII_UNMASK_OUTPUT", True),
        feedback_dir=_path("FEEDBACK_DIR", AGENT_ROOT / "runtime"),
        feedback_inject_limit=_int("FEEDBACK_INJECT_LIMIT", 5),
        data_file=_path("AGENT_DATA_FILE", AGENT_ROOT / "data" / "portfolio.json"),
        cors_origins=tuple(o.strip() for o in origins.split(",") if o.strip()),
    )
