"""Kết nối LangSmith Tracing cho Rexcel Portfolio Agent.

Thiết kế:
- Tùy chọn (optional): nếu chưa cài gói `langsmith` hoặc `enabled = false` / chưa điền
  `LANGSMITH_API_KEY`, mọi hàm đều chạy ở chế độ no-op, không phát sinh lỗi hay độ trễ.
- An toàn PII: chỉ nhận `masked_query`, output tool đã che và `answer_masked` (trước bước unmask)
  để email, SĐT, CCCD và tên người không bị gửi thô lên LangSmith.
- Fail-open: mọi lỗi mạng / SDK khi gửi trace hoặc feedback đều chỉ ghi cảnh báo log,
  tuyệt đối không làm gián đoạn luồng trả lời của agent.
"""

from __future__ import annotations

import json
import logging
import uuid
from contextlib import contextmanager, nullcontext
from datetime import datetime, timezone
from typing import Any, Iterator, Literal

from .config import Settings

logger = logging.getLogger(__name__)

try:
    from langsmith import Client as _LangSmithClient
    from langsmith import tracing_context as _tracing_context
    from langsmith.run_trees import RunTree as _RunTree
    from langsmith.wrappers import wrap_openai as _wrap_openai

    LANGSMITH_AVAILABLE = True
except ImportError:  # pragma: no cover - phụ thuộc môi trường cài đặt
    _LangSmithClient = None  # type: ignore[assignment]
    _tracing_context = None  # type: ignore[assignment]
    _RunTree = None  # type: ignore[assignment]
    _wrap_openai = None  # type: ignore[assignment]
    LANGSMITH_AVAILABLE = False

_REXCEL_TRACE_NAMESPACE = uuid.UUID("6b4fd800-2026-4000-8000-72657863656c")
Rating = Literal["up", "down"]


def trace_id_to_run_uuid(trace_id: str) -> uuid.UUID:
    """Ánh xạ tất định `trace_id` nội bộ (12 ký tự hex) sang UUID hợp lệ của LangSmith run."""
    return uuid.uuid5(_REXCEL_TRACE_NAMESPACE, trace_id.strip())


def _safe_json_loads(raw: str) -> dict[str, Any]:
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else {"value": parsed}
    except json.JSONDecodeError:
        return {"raw": raw}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class TraceSpan:
    """Đại diện cho một lượt chạy agent đang được trace (hoặc no-op khi tắt)."""

    def __init__(
        self,
        *,
        active: bool,
        run_id: uuid.UUID,
        project: str,
        run_tree: Any | None = None,
        client: Any | None = None,
    ) -> None:
        self.active = active
        self.run_id = run_id
        self._project = project
        self._run_tree = run_tree
        self._client = client
        self._finished = False

    def record_tool(self, name: str, arguments: str, output_masked: str) -> None:
        """Ghi nhận một bước gọi tool con dưới root run."""
        if not self.active:
            return
        inputs = _safe_json_loads(arguments)
        outputs = {"output": output_masked}
        try:
            if self._run_tree is not None:
                child = self._run_tree.create_child(
                    name=name,
                    run_type="tool",
                    inputs=inputs,
                )
                child.post()
                child.end(outputs=outputs)
                child.patch()
            elif self._client is not None:
                tool_run_id = uuid.uuid4()
                now = _utc_now()
                self._client.create_run(
                    id=tool_run_id,
                    parent_run_id=self.run_id,
                    name=name,
                    run_type="tool",
                    project_name=self._project,
                    inputs=inputs,
                    outputs=outputs,
                    start_time=now,
                    end_time=now,
                )
        except Exception as exc:
            logger.warning("Không gửi được tool span '%s' lên LangSmith: %s", name, exc)

    def finish(
        self,
        *,
        answer_masked: dict[str, Any],
        judge: dict[str, Any] | None,
        revisions: int,
        blocked_action: str | None,
        pii_masked: list[str],
    ) -> None:
        """Đóng root run kèm kết quả đã che PII và thông tin kiểm định từ judge."""
        if not self.active or self._finished:
            return
        self._finished = True
        outputs: dict[str, Any] = {
            "answer": answer_masked,
            "judge": judge,
            "revisions": revisions,
            "blocked_action": blocked_action,
            "pii_masked": pii_masked,
        }
        try:
            if self._run_tree is not None:
                self._run_tree.end(outputs=outputs)
                self._run_tree.patch()
            elif self._client is not None:
                self._client.update_run(
                    run_id=self.run_id,
                    outputs=outputs,
                    end_time=_utc_now(),
                )
        except Exception as exc:
            logger.warning("Không cập nhật được kết quả trace LangSmith: %s", exc)

    def fail(self, error: BaseException) -> None:
        """Đánh dấu root run gặp lỗi nếu agent dừng giữa chừng."""
        if not self.active or self._finished:
            return
        self._finished = True
        err_msg = f"{type(error).__name__}: {error}"
        try:
            if self._run_tree is not None:
                self._run_tree.end(error=err_msg)
                self._run_tree.patch()
            elif self._client is not None:
                self._client.update_run(
                    run_id=self.run_id,
                    error=err_msg,
                    end_time=_utc_now(),
                )
        except Exception as exc:
            logger.warning("Không cập nhật được lỗi trace LangSmith: %s", exc)


class LangSmithTracer:
    """Bộ điều phối kết nối LangSmith cho toàn vòng đời câu hỏi và feedback."""

    def __init__(self, settings: Settings, client: Any | None = None) -> None:
        self._s = settings
        self._injected_client = client is not None
        self._client = client
        if (
            self._client is None
            and settings.langsmith_enabled
            and settings.has_langsmith_key
            and LANGSMITH_AVAILABLE
            and _LangSmithClient is not None
        ):
            try:
                self._client = _LangSmithClient(
                    api_key=settings.langsmith_api_key,
                    api_url=settings.langsmith_endpoint,
                )
            except Exception as exc:
                logger.warning("Khởi tạo LangSmith Client thất bại, chuyển sang chế độ tắt: %s", exc)
                self._client = None

    @property
    def active(self) -> bool:
        return bool(
            self._s.langsmith_enabled
            and self._client is not None
            and (self._injected_client or (LANGSMITH_AVAILABLE and self._s.has_langsmith_key))
        )

    def status(self) -> dict[str, Any]:
        """Trạng thái an toàn để trả về qua endpoint `/health` (không lộ API key)."""
        return {
            "enabled": self._s.langsmith_enabled,
            "active": self.active,
            "sdk_installed": LANGSMITH_AVAILABLE,
            "has_api_key": self._s.has_langsmith_key,
            "project": self._s.langsmith_project,
            "endpoint": self._s.langsmith_endpoint,
            "sync_feedback": self._s.langsmith_sync_feedback,
            "tags": list(self._s.langsmith_tags),
        }

    def wrap_openai_client(self, openai_client: Any) -> Any:
        """Bọc `openai.OpenAI` bằng `langsmith.wrappers.wrap_openai` khi tracing đang bật."""
        if not self.active or not LANGSMITH_AVAILABLE or _wrap_openai is None:
            return openai_client
        try:
            return _wrap_openai(openai_client, client=self._client)
        except TypeError:
            return _wrap_openai(openai_client)
        except Exception as exc:
            logger.warning("Không bọc được OpenAI client với LangSmith: %s", exc)
            return openai_client

    @contextmanager
    def trace_run(
        self,
        *,
        trace_id: str,
        role: str,
        masked_query: str,
        user_id: str | None = None,
    ) -> Iterator[TraceSpan]:
        """Mở root span cho một câu hỏi của người dùng."""
        run_id = trace_id_to_run_uuid(trace_id)
        if not self.active:
            yield TraceSpan(active=False, run_id=run_id, project=self._s.langsmith_project)
            return

        inputs = {"query": masked_query, "role": role, "user_id": user_id}
        tags = [*self._s.langsmith_tags, f"role:{role}"]
        metadata = {
            "trace_id": trace_id,
            "role": role,
            "model": self._s.agent_model,
            "answer_check": "code",
            "pii_mask_enabled": self._s.pii_mask_enabled,
        }

        run_tree = None
        if LANGSMITH_AVAILABLE and _RunTree is not None and not self._injected_client:
            try:
                run_tree = _RunTree(
                    id=run_id,
                    name="rexcel_portfolio_agent",
                    run_type="chain",
                    project_name=self._s.langsmith_project,
                    inputs=inputs,
                    tags=tags,
                    extra={"metadata": metadata},
                    client=self._client,
                )
                run_tree.post()
            except Exception as exc:
                logger.warning("Không khởi tạo được RunTree LangSmith: %s", exc)
                run_tree = None
        elif self._client is not None:
            try:
                self._client.create_run(
                    id=run_id,
                    name="rexcel_portfolio_agent",
                    run_type="chain",
                    project_name=self._s.langsmith_project,
                    inputs=inputs,
                    tags=tags,
                    extra={"metadata": metadata},
                    start_time=_utc_now(),
                )
            except Exception as exc:
                logger.warning("Không gửi được create_run lên LangSmith: %s", exc)

        span = TraceSpan(
            active=True,
            run_id=run_id,
            project=self._s.langsmith_project,
            run_tree=run_tree,
            client=self._client,
        )

        ctx = (
            _tracing_context(
                parent=run_tree,
                project_name=self._s.langsmith_project,
                enabled=True,
                client=self._client,
            )
            if (run_tree is not None and _tracing_context is not None)
            else nullcontext()
        )

        with ctx:
            try:
                yield span
            except BaseException as exc:
                span.fail(exc)
                raise

    def send_feedback(self, trace_id: str, rating: Rating, comment: str | None = None) -> bool:
        """Đồng bộ đánh giá 👍 (1.0) / 👎 (0.0) lên LangSmith Feedback ứng với `run_id`."""
        if not self.active or not self._s.langsmith_sync_feedback or self._client is None:
            return False
        score = 1.0 if rating == "up" else 0.0
        clean_comment = (comment or "").strip()[:1000] or None
        try:
            self._client.create_feedback(
                run_id=trace_id_to_run_uuid(trace_id),
                key="user_rating",
                score=score,
                comment=clean_comment,
            )
            return True
        except Exception as exc:
            logger.warning("Không gửi được feedback lên LangSmith cho trace=%s: %s", trace_id, exc)
            return False

