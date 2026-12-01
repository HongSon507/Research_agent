"""Cấu hình agent.

- .env (thư mục gốc repo): chỉ chứa bí mật và model, gồm OPENAI_API_KEY, AGENT_MODEL, LANGSMITH_API_KEY.
- agent/agent_config.toml: mọi cấu hình còn lại (tools, output format, feedback, PII, server, langsmith).
"""

from __future__ import annotations

import os
import tomllib
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parents[2]
AGENT_ROOT = REPO_ROOT / "agent"
DEFAULT_CONFIG_FILE = AGENT_ROOT / "agent_config.toml"

ALL_TOOLS = (
    "get_portfolio_overview",
    "list_projects",
    "get_project_detail",
    "find_at_risk_projects",
    "analyze_budget",
)
OUTPUT_FORMATS = ("json", "markdown")
DEFAULT_MODEL = "gpt-4o-mini"


class ConfigError(ValueError):
    """Cấu hình .env hoặc agent_config.toml thiếu hoặc sai."""


@dataclass(frozen=True)
class Settings:
    openai_api_key: str
    agent_model: str
    agent_temperature: float
    agent_max_tool_steps: int
    enabled_tools: tuple[str, ...]
    output_format: str
    max_revisions: int
    pii_mask_enabled: bool
    pii_mask_names: bool
    pii_unmask_output: bool
    feedback_dir: Path
    feedback_inject_limit: int
    data_file: Path
    cors_origins: tuple[str, ...]
    langsmith_enabled: bool = False
    langsmith_api_key: str = ""
    langsmith_endpoint: str = "https://api.smith.langchain.com"
    langsmith_project: str = "rexcel-portfolio-agent"
    langsmith_sync_feedback: bool = True
    langsmith_tags: tuple[str, ...] = ("rexcel", "phase-1")

    @property
    def has_api_key(self) -> bool:
        return bool(self.openai_api_key) and not self.openai_api_key.startswith("sk-your")

    @property
    def has_langsmith_key(self) -> bool:
        return bool(self.langsmith_api_key) and not self.langsmith_api_key.startswith(("lsv2_your", "ls__your"))

    def require_api_key(self) -> None:
        if not self.has_api_key:
            raise ConfigError("Chưa có OPENAI_API_KEY. Mở file .env ở thư mục gốc và điền key của bạn.")


class _Section:
    """Đọc một bảng TOML có kiểm tra kiểu, báo lỗi rõ tên khóa."""

    def __init__(self, name: str, data: dict[str, Any]) -> None:
        self._name = name
        self._data = data

    def get(self, key: str, expected: type | tuple[type, ...], default: Any) -> Any:
        value = self._data.get(key, default)
        # bool là lớp con của int trong Python, nên phải chặn riêng.
        if isinstance(value, bool) and bool not in (expected if isinstance(expected, tuple) else (expected,)):
            raise ConfigError(f"[{self._name}] {key} không được là true/false")
        if not isinstance(value, expected):
            raise ConfigError(f"[{self._name}] {key} sai kiểu: nhận '{value!r}'")
        return value

    def number(self, key: str, default: float, minimum: float | None = None) -> float:
        value = float(self.get(key, (int, float), default))
        if minimum is not None and value < minimum:
            raise ConfigError(f"[{self._name}] {key} phải >= {minimum}, nhận {value}")
        return value


def _resolve(path_str: str) -> Path:
    path = Path(path_str)
    return path if path.is_absolute() else REPO_ROOT / path


def _read_toml(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise ConfigError(f"Không thấy file cấu hình {path}")
    try:
        return tomllib.loads(path.read_text(encoding="utf-8"))
    except tomllib.TOMLDecodeError as exc:
        raise ConfigError(f"File {path.name} sai cú pháp TOML: {exc}") from exc


def load_settings(env_file: Path | None = None, config_file: Path | None = None) -> Settings:
    load_dotenv(env_file or REPO_ROOT / ".env", override=False)
    raw = _read_toml(config_file or DEFAULT_CONFIG_FILE)

    def section(name: str) -> _Section:
        data = raw.get(name, {})
        if not isinstance(data, dict):
            raise ConfigError(f"[{name}] phải là một bảng TOML")
        return _Section(name, data)

    agent, tools, output = section("agent"), section("tools"), section("output")
    feedback, pii, server = section("feedback"), section("pii"), section("server")
    langsmith = section("langsmith")

    enabled = tuple(tools.get("enabled", list, list(ALL_TOOLS)))
    unknown = [t for t in enabled if t not in ALL_TOOLS]
    if unknown:
        raise ConfigError(f"[tools] enabled có tool không tồn tại: {unknown}. Hợp lệ: {list(ALL_TOOLS)}")

    output_format = output.get("format", str, "json").strip().lower()
    if output_format not in OUTPUT_FORMATS:
        raise ConfigError(f"[output] format phải là một trong {OUTPUT_FORMATS}")

    model = os.getenv("AGENT_MODEL", "").strip() or DEFAULT_MODEL
    origins = server.get("cors_origins", list, ["http://localhost:3000"])

    env_tracing = os.getenv("LANGSMITH_TRACING", "").strip().lower()
    ls_enabled = (
        env_tracing in ("true", "1", "yes")
        if env_tracing
        else langsmith.get("enabled", bool, False)
    )
    ls_project = (
        os.getenv("LANGSMITH_PROJECT", "").strip()
        or langsmith.get("project", str, "rexcel-portfolio-agent").strip()
        or "rexcel-portfolio-agent"
    )
    ls_endpoint = (
        os.getenv("LANGSMITH_ENDPOINT", "").strip()
        or "https://api.smith.langchain.com"
    )
    ls_tags = langsmith.get("tags", list, ["rexcel", "phase-1"])

    return Settings(
        openai_api_key=os.getenv("OPENAI_API_KEY", "").strip(),
        agent_model=model,
        agent_temperature=agent.number("temperature", 0.1, minimum=0),
        agent_max_tool_steps=int(agent.number("max_tool_steps", 6, minimum=1)),
        enabled_tools=enabled,
        output_format=output_format,
        max_revisions=int(feedback.number("max_revisions", 1, minimum=0)),
        pii_mask_enabled=pii.get("mask", bool, True),
        pii_mask_names=pii.get("mask_names", bool, True),
        pii_unmask_output=pii.get("unmask_output", bool, True),
        feedback_dir=_resolve(feedback.get("dir", str, "agent/runtime")),
        feedback_inject_limit=int(feedback.number("inject_limit", 5, minimum=0)),
        data_file=_resolve(server.get("data_file", str, "agent/data/portfolio.json")),
        cors_origins=tuple(str(o) for o in origins),
        langsmith_enabled=ls_enabled,
        langsmith_api_key=os.getenv("LANGSMITH_API_KEY", "").strip(),
        langsmith_endpoint=ls_endpoint,
        langsmith_project=ls_project,
        langsmith_sync_feedback=langsmith.get("sync_feedback", bool, True),
        langsmith_tags=tuple(str(t) for t in ls_tags),
    )
