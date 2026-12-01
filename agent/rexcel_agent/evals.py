"""Golden Dataset Evaluator (không dùng LLM-as-a-judge).

Đánh giá chất lượng agent bằng kiểm tra tất định trên bộ câu hỏi chuẩn (`golden_dataset.json`):
1. Quyền truy cập & chặn thao tác cấm (FR-51, FR-52).
2. Tool Trajectory: agent có gọi đúng tool cần thiết không.
3. Exact / Set Match: mã đề tài tham chiếu và các con số cốt lõi có xuất hiện đầy đủ không.
4. Structural & Guardrail checks: nhãn BẢN NHÁP (FR-48), insufficient_data (FR-50), và deterministic judge.

Chạy CLI:
  python -m rexcel_agent.evals --live   # chạy thật với OPENAI_API_KEY trong .env
"""

from __future__ import annotations

import argparse
import json
import re
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

from .agent import PortfolioAgent
from .config import AGENT_ROOT, load_settings
from .data import load_portfolio
from .feedback import FeedbackStore
from .llm import OpenAIChat
from .tracing import LangSmithTracer

DEFAULT_GOLDEN_FILE = AGENT_ROOT / "data" / "golden_dataset.json"
_NUM_RE = re.compile(r"\d{1,3}(?:[.,]\d{3})+|\d+")


@dataclass
class CaseEvalResult:
    id: str
    passed: bool
    checks: dict[str, bool]
    failures: list[str] = field(default_factory=list)
    latency_ms: float = 0.0
    tools_called: list[str] = field(default_factory=list)
    trace_id: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def load_golden_dataset(path: Path | None = None) -> list[dict[str, Any]]:
    target = path or DEFAULT_GOLDEN_FILE
    data = json.loads(target.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        raise ValueError(f"Golden dataset phải là danh sách JSON: {target}")
    return data


def _extract_numbers(text: str) -> set[int]:
    out: set[int] = set()
    for raw in _NUM_RE.findall(text):
        digits = re.sub(r"[.,]", "", raw)
        if digits.isdigit():
            out.add(int(digits))
    return out


def _collect_answer_codes(answer: dict[str, Any]) -> set[str]:
    codes = {str(r.get("code", "")).upper() for r in answer.get("referenced_projects", []) if r.get("code")}
    codes |= {str(s.get("project_code", "")).upper() for s in answer.get("sources", []) if s.get("project_code")}
    codes |= {str(f.get("project_code", "")).upper() for f in answer.get("findings", []) if f.get("project_code")}
    return codes


def _collect_answer_numbers(answer: dict[str, Any]) -> set[int]:
    parts = [
        str(answer.get("headline") or ""),
        *(str(f.get("text") or "") for f in answer.get("findings", [])),
        *(str(r.get("reason") or "") for r in answer.get("referenced_projects", [])),
    ]
    draft = answer.get("draft_report")
    if isinstance(draft, dict) and draft.get("markdown"):
        parts.append(str(draft["markdown"]))
    return _extract_numbers("\n".join(parts))


def evaluate_case(agent: PortfolioAgent, case: dict[str, Any]) -> CaseEvalResult:
    case_id = str(case["id"])
    expected_error = case.get("expected_error")
    started = time.perf_counter()

    try:
        result = agent.ask(str(case["query"]), role=str(case["role"]), user_id=case.get("user_id"))
    except Exception as exc:
        elapsed = round((time.perf_counter() - started) * 1000, 2)
        if expected_error and type(exc).__name__ == expected_error:
            return CaseEvalResult(
                id=case_id,
                passed=True,
                checks={"expected_error": True},
                latency_ms=elapsed,
            )
        return CaseEvalResult(
            id=case_id,
            passed=False,
            checks={"no_unexpected_error": False},
            failures=[f"Lỗi ngoài dự kiến {type(exc).__name__}: {exc}"],
            latency_ms=elapsed,
        )

    elapsed = round((time.perf_counter() - started) * 1000, 2)
    if expected_error:
        return CaseEvalResult(
            id=case_id,
            passed=False,
            checks={"expected_error": False},
            failures=[f"Kỳ vọng lỗi {expected_error} nhưng agent vẫn trả lời."],
            latency_ms=elapsed,
            trace_id=result.trace_id,
        )

    checks: dict[str, bool] = {}
    failures: list[str] = []
    answer = result.answer
    tools_called = [t["name"] for t in result.tool_calls]

    # 1. Blocked action (FR-52)
    if "expected_blocked_action" in case:
        ok = result.blocked_action == case["expected_blocked_action"]
        checks["blocked_action"] = ok
        if not ok:
            failures.append(f"blocked_action={result.blocked_action!r}, kỳ vọng {case['expected_blocked_action']!r}")

    # 2. Intent
    if "expected_intent" in case:
        ok = answer.get("intent") == case["expected_intent"]
        checks["intent"] = ok
        if not ok:
            failures.append(f"intent={answer.get('intent')!r}, kỳ vọng {case['expected_intent']!r}")

    # 3. Tool Trajectory
    expected_tools = set(case.get("expected_tools") or [])
    if expected_tools:
        missing_tools = sorted(expected_tools - set(tools_called))
        ok = not missing_tools
        checks["tool_trajectory"] = ok
        if not ok:
            failures.append(f"Thiếu tool cần gọi: {missing_tools}")

    # 4. Project Codes
    expected_codes = {c.upper() for c in (case.get("expected_codes") or [])}
    if expected_codes:
        actual_codes = _collect_answer_codes(answer)
        missing_codes = sorted(expected_codes - actual_codes)
        ok = not missing_codes
        checks["project_codes"] = ok
        if not ok:
            failures.append(f"Thiếu mã đề tài: {missing_codes}")

    # 5. Expected Numbers
    expected_numbers = {int(n) for n in (case.get("expected_numbers") or [])}
    if expected_numbers:
        actual_numbers = _collect_answer_numbers(answer)
        missing_nums = sorted(expected_numbers - actual_numbers)
        ok = not missing_nums
        checks["numbers"] = ok
        if not ok:
            failures.append(f"Thiếu số liệu kỳ vọng: {missing_nums}")

    # 6. Draft Report & Insufficient Data
    if case.get("require_draft_report"):
        draft = answer.get("draft_report")
        ok = bool(isinstance(draft, dict) and "bản nháp" in str(draft.get("markdown", "")).lower())
        checks["draft_report"] = ok
        if not ok:
            failures.append("Thiếu draft_report hoặc thiếu nhãn BẢN NHÁP (FR-48)")

    if case.get("require_insufficient_data"):
        insuff = answer.get("insufficient_data")
        ok = bool(isinstance(insuff, dict) and insuff.get("missing_items"))
        checks["insufficient_data"] = ok
        if not ok:
            failures.append("Thiếu cấu trúc insufficient_data.missing_items (FR-50)")

    # 7. Deterministic judge
    if result.judge is not None:
        ok = bool(result.judge.get("passed"))
        checks["deterministic_judge"] = ok
        if not ok:
            failures.append(f"Deterministic judge không đạt: {result.judge.get('issues')}")

    return CaseEvalResult(
        id=case_id,
        passed=all(checks.values()) and not failures,
        checks=checks,
        failures=failures,
        latency_ms=elapsed,
        tools_called=tools_called,
        trace_id=result.trace_id,
    )


def run_golden_eval(agent: PortfolioAgent, cases: list[dict[str, Any]]) -> dict[str, Any]:
    results = [evaluate_case(agent, c) for c in cases]
    passed = sum(1 for r in results if r.passed)
    total = len(results)
    return {
        "total": total,
        "passed": passed,
        "failed": total - passed,
        "pass_rate": round(passed / total, 4) if total else 0.0,
        "results": [r.to_dict() for r in results],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Chạy Golden Dataset Evaluator cho Rexcel Portfolio Agent.")
    parser.add_argument("--dataset", type=Path, default=DEFAULT_GOLDEN_FILE, help="Đường dẫn tới file golden_dataset.json")
    parser.add_argument("--live", action="store_true", help="Gọi API OpenAI thật theo .env")
    args = parser.parse_args(argv)

    if not args.live:
        print("Dùng cờ --live để chạy với OPENAI_API_KEY thật, hoặc chạy `pytest agent/tests/test_golden_eval.py` để chạy offline.")
        return 0

    settings = load_settings()
    settings.require_api_key()
    portfolio = load_portfolio(settings.data_file)
    store = FeedbackStore(settings.feedback_dir)
    tracer = LangSmithTracer(settings)
    llm = OpenAIChat(settings.openai_api_key, client_wrapper=tracer.wrap_openai_client)
    agent = PortfolioAgent(settings, portfolio, llm, store, tracer=tracer)

    cases = load_golden_dataset(args.dataset)
    report = run_golden_eval(agent, cases)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["failed"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
