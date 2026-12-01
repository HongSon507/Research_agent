"""Feedback loop phía người dùng: lưu trace của mỗi câu trả lời và đánh giá 👍/👎.

Các góp ý 👎 gần nhất được đưa lại vào system prompt như "bài học" cho lần trả lời sau.
Dữ liệu lưu ở dạng đã che PII.
"""

from __future__ import annotations

import json
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

Rating = Literal["up", "down"]


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class FeedbackStore:
    def __init__(self, directory: Path) -> None:
        self._dir = directory
        self._lock = threading.Lock()

    @property
    def traces_file(self) -> Path:
        return self._dir / "traces.jsonl"

    @property
    def feedback_file(self) -> Path:
        return self._dir / "feedback.jsonl"

    def _append(self, path: Path, record: dict[str, Any]) -> None:
        with self._lock:
            self._dir.mkdir(parents=True, exist_ok=True)
            with path.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(record, ensure_ascii=False) + "\n")

    def _read(self, path: Path) -> list[dict[str, Any]]:
        if not path.exists():
            return []
        rows = []
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError:
                continue  # bỏ qua dòng hỏng thay vì làm sập agent
        return rows

    def save_trace(self, trace: dict[str, Any]) -> None:
        self._append(self.traces_file, {"ts": _now(), **trace})

    def find_trace(self, trace_id: str) -> dict[str, Any] | None:
        return next((t for t in self._read(self.traces_file) if t.get("trace_id") == trace_id), None)

    def save_feedback(self, trace_id: str, rating: Rating, comment: str | None) -> dict[str, Any]:
        trace = self.find_trace(trace_id)
        if trace is None:
            raise KeyError(trace_id)
        record = {
            "ts": _now(),
            "trace_id": trace_id,
            "rating": rating,
            "comment": (comment or "").strip()[:1000],
            "query_masked": trace.get("query_masked"),
        }
        self._append(self.feedback_file, record)
        return record

    def recent_lessons(self, limit: int) -> list[str]:
        """Bài học cho prompt: các góp ý 👎 gần nhất của người dùng."""
        if limit <= 0:
            return []
        negatives = [f for f in self._read(self.feedback_file) if f.get("rating") == "down" and f.get("comment")]
        return [f"- Người dùng chê câu \"{f.get('query_masked')}\": {f['comment']}" for f in negatives[-limit:]]

    def stats(self) -> dict[str, Any]:
        feedback = self._read(self.feedback_file)
        traces = self._read(self.traces_file)
        checked = [t for t in traces if t.get("judge")]
        return {
            "traces": len(traces),
            "feedback_up": sum(1 for f in feedback if f.get("rating") == "up"),
            "feedback_down": sum(1 for f in feedback if f.get("rating") == "down"),
            "code_check_pass_rate": (
                round(sum(1 for t in checked if t["judge"].get("passed")) / len(checked), 3) if checked else None
            ),
            "guardrail_hits": sum(1 for t in traces if t.get("guardrail") and t.get("guardrail") != "intro"),
        }
