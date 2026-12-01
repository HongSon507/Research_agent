"""Lớp mỏng bọc OpenAI Chat Completions, để agent và test dùng chung một interface."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Any, Callable, Protocol

import openai

logger = logging.getLogger(__name__)


class LLMError(RuntimeError):
    """Lỗi khi gọi LLM, kèm thông điệp thân thiện cho người dùng."""

    def __init__(self, message: str, retryable: bool = False) -> None:
        super().__init__(message)
        self.retryable = retryable


@dataclass(frozen=True)
class ToolCall:
    id: str
    name: str
    arguments: str


@dataclass(frozen=True)
class LLMReply:
    content: str | None
    tool_calls: tuple[ToolCall, ...]
    finish_reason: str | None
    refusal: str | None = None

    def as_message(self) -> dict[str, Any]:
        """Dạng message để append lại vào lịch sử hội thoại."""
        message: dict[str, Any] = {"role": "assistant", "content": self.content}
        if self.tool_calls:
            message["tool_calls"] = [
                {"id": c.id, "type": "function", "function": {"name": c.name, "arguments": c.arguments}}
                for c in self.tool_calls
            ]
        return message


class ChatLLM(Protocol):
    def complete(
        self,
        *,
        model: str,
        messages: list[dict[str, Any]],
        temperature: float,
        tools: list[dict[str, Any]] | None = None,
        response_schema: tuple[str, dict[str, Any]] | None = None,
        tool_choice: str | None = None,
    ) -> LLMReply: ...


class OpenAIChat:
    def __init__(
        self,
        api_key: str,
        base_url: str | None = None,
        timeout: float = 60.0,
        client_wrapper: Callable[[Any], Any] | None = None,
    ) -> None:
        raw_client = openai.OpenAI(api_key=api_key, base_url=base_url, timeout=timeout, max_retries=2)
        self._client = client_wrapper(raw_client) if client_wrapper is not None else raw_client

    def complete(
        self,
        *,
        model: str,
        messages: list[dict[str, Any]],
        temperature: float,
        tools: list[dict[str, Any]] | None = None,
        response_schema: tuple[str, dict[str, Any]] | None = None,
        tool_choice: str | None = None,
    ) -> LLMReply:
        kwargs: dict[str, Any] = {"model": model, "messages": messages, "temperature": temperature}
        if tools:
            kwargs["tools"] = tools
            kwargs["parallel_tool_calls"] = False  # strict tool schema yêu cầu tắt gọi song song
            if tool_choice:
                kwargs["tool_choice"] = tool_choice
        if response_schema:
            name, schema = response_schema
            kwargs["response_format"] = {
                "type": "json_schema",
                "json_schema": {"name": name, "schema": schema, "strict": True},
            }
        try:
            response = self._client.chat.completions.create(**kwargs)
        except openai.AuthenticationError as exc:
            raise LLMError("OPENAI_API_KEY không hợp lệ. Kiểm tra lại file .env.") from exc
        except openai.NotFoundError as exc:
            raise LLMError(f"Model '{model}' không tồn tại hoặc key không có quyền dùng.") from exc
        except openai.RateLimitError as exc:
            raise LLMError("Đã vượt giới hạn gọi OpenAI hoặc hết quota. Thử lại sau.", retryable=True) from exc
        except openai.BadRequestError as exc:
            logger.error("OpenAI từ chối request: %s", exc)
            raise LLMError(f"OpenAI từ chối request: {exc.message}") from exc
        except openai.APIConnectionError as exc:
            raise LLMError("Không kết nối được tới OpenAI. Kiểm tra mạng.", retryable=True) from exc
        except openai.APIStatusError as exc:
            raise LLMError(f"OpenAI lỗi {exc.status_code}. Thử lại sau.", retryable=exc.status_code >= 500) from exc

        choice = response.choices[0]
        msg = choice.message
        calls = tuple(
            ToolCall(id=c.id, name=c.function.name, arguments=c.function.arguments or "{}")
            for c in (msg.tool_calls or [])
            if c.type == "function"
        )
        return LLMReply(
            content=msg.content,
            tool_calls=calls,
            finish_reason=choice.finish_reason,
            refusal=getattr(msg, "refusal", None),
        )
