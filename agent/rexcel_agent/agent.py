"""Orchestrator của Research Portfolio Intelligence Agent.

Luồng một câu hỏi (PRD 5.3):
  kiểm tra quyền → chặn thao tác cấm (FR-52) → che PII → vòng lặp tool calling →
  output JSON theo schema → judge → nếu chưa đạt thì tự sửa (feedback loop) → bỏ che PII → lưu trace.
"""

from __future__ import annotations

import json
import logging
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Callable

from pydantic import ValidationError

from .config import Settings
from .data import AI_AGENT_ROLES, ROLES, Portfolio, visible_projects
from .feedback import FeedbackStore
from .judge import JudgeResult, judge_answer, leaks_system_prompt
from .llm import ChatLLM, LLMError
from .pii import PiiMasker
from .policy import classify_topic, detect_forbidden_action
from .prompts import LESSONS_HEADER, REVISION_PROMPT, SYSTEM_PROMPT, TOPIC_PROMPT
from .schemas import AgentAnswer, TopicVerdict, strict_json_schema
from .tools import build_tool_specs, execute_tool
from .tracing import LangSmithTracer, TraceSpan, trace_id_to_run_uuid

logger = logging.getLogger(__name__)

MAX_QUERY_CHARS = 2000
ROLE_LABELS = {
    "research_office": "Research Office",
    "leadership": "Lãnh đạo trường",
    "pi": "Chủ nhiệm đề tài (PI)",
    "member": "Thành viên dự án",
    "admin": "Quản trị hệ thống",
}
_ANSWER_SCHEMA = strict_json_schema(AgentAnswer)
_TOPIC_SCHEMA = strict_json_schema(TopicVerdict)


class AgentError(RuntimeError):
    """Agent không tạo được câu trả lời hợp lệ."""


@dataclass
class AgentResult:
    trace_id: str
    answer: dict[str, Any]
    judge: dict[str, Any] | None
    revisions: int
    tool_calls: list[dict[str, str]]
    blocked_action: str | None = None
    markdown: str | None = None
    pii_masked: list[str] = field(default_factory=list)
    # Guardrail đã can thiệp: intro | off_topic | prompt_injection | off_topic_output | prompt_leak_output | None
    guardrail: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "trace_id": self.trace_id,
            "answer": self.answer,
            "guardrail": self.guardrail,
            "markdown": self.markdown,
            "judge": self.judge,
            "revisions": self.revisions,
            "tool_calls": self.tool_calls,
            "blocked_action": self.blocked_action,
            "pii_masked": self.pii_masked,
        }


def render_markdown(answer: dict[str, Any]) -> str:
    """Output format dạng markdown (AGENT_OUTPUT_FORMAT=markdown)."""
    lines = [f"### {answer['headline']}", "", answer.get("message", ""), ""]
    for f in answer.get("findings", []):
        label = "Sự kiện" if f["kind"] == "fact" else "Dự đoán / Rủi ro"
        reason = f" — *Lý do:* {f['reason']}" if f.get("reason") else ""
        lines.append(f"- **[{label}]** {f['text']}{reason}")
    missing = answer.get("insufficient_data")
    if missing:
        lines += ["", "**Dữ liệu chưa đủ để kết luận:**"]
        lines += [f"- {m}" for m in missing["missing_items"]]
        lines.append(missing["explanation"])
    if answer.get("referenced_projects"):
        lines += ["", "**Đề tài liên quan:**"]
        lines += [f"- `{r['code']}` {r.get('title') or ''}: {r['reason']}" for r in answer["referenced_projects"]]
    if answer.get("sources"):
        lines += ["", "**Nguồn dữ liệu:**"]
        lines += [f"- `{s['project_code']}`: {s['record_ref']}" for s in answer["sources"]]
    if answer.get("draft_report"):
        lines += ["", "---", answer["draft_report"]["markdown"]]
    return "\n".join(lines)


class PortfolioAgent:
    def __init__(
        self,
        settings: Settings,
        portfolio: Portfolio,
        llm: ChatLLM | None,
        store: FeedbackStore,
        tracer: LangSmithTracer | None = None,
    ) -> None:
        self._s = settings
        self._portfolio = portfolio
        self._llm = llm
        self._store = store
        self._tracer = tracer or LangSmithTracer(settings)
        self._tools = build_tool_specs(settings.enabled_tools)

    # ---------- public ----------

    def ask(self, query: str, role: str, user_id: str | None = None) -> AgentResult:
        query = (query or "").strip()
        if not query:
            raise ValueError("Câu hỏi không được để trống.")
        if len(query) > MAX_QUERY_CHARS:
            raise ValueError(f"Câu hỏi quá dài (tối đa {MAX_QUERY_CHARS} ký tự).")
        if role not in ROLES:
            raise ValueError(f"Vai trò không hợp lệ: {role}")
        if role not in AI_AGENT_ROLES:
            raise PermissionError(
                "Vai trò này không được dùng AI Assistant (chỉ Research Office và Lãnh đạo trường)."
            )

        trace_id = uuid.uuid4().hex[:12]
        user = self._portfolio.find_user(user_id, role)
        projects = visible_projects(self._portfolio, role, user)
        masker = PiiMasker(person_names=self._portfolio.person_names(), mask_names=self._s.pii_mask_names)
        mask: Callable[[str], str] = masker.mask if self._s.pii_mask_enabled else (lambda t: t)
        masked_query = mask(query)

        blocked = detect_forbidden_action(query)
        with self._tracer.trace_run(
            trace_id=trace_id,
            role=role,
            masked_query=masked_query,
            user_id=user_id,
        ) as span:
            if blocked:
                return self._finish(
                    trace_id, role, masked_query, _blocked_answer(blocked), None, 0, [], blocked, masker, span
                )

            # Guardrail chủ đề lớp 1: bằng code, không gọi LLM.
            topic = classify_topic(query)
            if topic in ("injection", "small_talk"):
                return self._guarded(trace_id, role, masked_query, masker, span, topic)

            self._s.require_api_key()
            if self._llm is None:
                raise AgentError("Chưa khởi tạo LLM client.")

            # Guardrail chủ đề lớp 2: câu không rõ chủ đề → một lượt phân loại rẻ bằng LLM.
            if topic == "unknown":
                llm_topic = self._classify_topic_llm(masked_query)
                if llm_topic != "in_scope":
                    return self._guarded(trace_id, role, masked_query, masker, span, llm_topic)

            started = time.monotonic()
            messages: list[dict[str, Any]] = [
                {"role": "system", "content": self._system_prompt(role, len(projects), mask)},
                {"role": "user", "content": masked_query},
            ]
            tool_outputs: list[str] = []
            tool_log: list[dict[str, str]] = []
            visible_codes = {p["code"] for p in projects}

            answer: AgentAnswer | None = None
            verdict: JudgeResult | None = None
            revisions = 0
            for attempt in range(self._s.max_revisions + 1):
                answer = _ensure_draft_label(
                    self._run_tool_loop(messages, projects, mask, tool_outputs, tool_log, span)
                )
                # Kiểm tra câu trả lời bằng code (miễn phí, tức thì), không dùng LLM để chấm.
                verdict = judge_answer(answer=answer, visible_codes=visible_codes, tool_outputs=tool_outputs)
                if verdict.passed or attempt == self._s.max_revisions:
                    break
                # Feedback loop: đưa lỗi judge phát hiện lại cho agent để tự sửa.
                revisions += 1
                issues = "\n".join(f"- {i}" for i in verdict.issues) or "- Chất lượng chưa đạt ngưỡng."
                messages.append({"role": "user", "content": REVISION_PROMPT.format(issues=issues)})

            logger.info(
                "trace=%s tools=%d revisions=%d %.1fs", trace_id, len(tool_log), revisions, time.monotonic() - started
            )
            # Guardrail lớp 3 (đầu ra): không để lọt nội dung ngoài phạm vi hoặc nội dung hướng dẫn hệ thống,
            # thay bằng câu từ chối cố định.
            output_guard = None
            if answer is not None and leaks_system_prompt(answer):
                answer, output_guard = _refusal_answer("prompt_injection"), "prompt_leak_output"
            elif answer is not None and answer.intent == "out_of_scope":
                answer, output_guard = _refusal_answer("off_topic"), "off_topic_output"
            return self._finish(
                trace_id, role, masked_query, answer, verdict, revisions, tool_log, None, masker, span,
                guardrail=output_guard,
            )

    # ---------- internals ----------

    def _system_prompt(self, role: str, visible_count: int, mask: Callable[[str], str]) -> str:
        lessons = self._store.recent_lessons(self._s.feedback_inject_limit)
        lesson_text = LESSONS_HEADER + mask("\n".join(lessons)) if lessons else ""
        return SYSTEM_PROMPT.format(role=ROLE_LABELS[role], visible_count=visible_count, lessons=lesson_text)

    def _run_tool_loop(
        self,
        messages: list[dict[str, Any]],
        projects: list[dict[str, Any]],
        mask: Callable[[str], str],
        tool_outputs: list[str],
        tool_log: list[dict[str, str]],
        span: TraceSpan | None = None,
    ) -> AgentAnswer:
        assert self._llm is not None
        max_steps = self._s.agent_max_tool_steps
        for step in range(max_steps + 1):
            last_step = step == max_steps
            reply = self._llm.complete(
                model=self._s.agent_model,
                messages=messages,
                temperature=self._s.agent_temperature,
                tools=self._tools or None,
                response_schema=("agent_answer", _ANSWER_SCHEMA),
                # Hết lượt gọi tool thì buộc agent trả lời bằng dữ liệu đã có.
                tool_choice="none" if (last_step and self._tools) else None,
            )
            messages.append(reply.as_message())
            if reply.refusal:
                raise AgentError(f"Model từ chối trả lời: {reply.refusal}")

            if reply.tool_calls:
                for call in reply.tool_calls:
                    output = mask(execute_tool(call.name, call.arguments, projects, self._s.enabled_tools))
                    tool_outputs.append(output)
                    tool_log.append({"name": call.name, "arguments": call.arguments})
                    if span is not None:
                        span.record_tool(call.name, call.arguments, output)
                    messages.append({"role": "tool", "tool_call_id": call.id, "content": output})
                continue

            if reply.finish_reason == "length":
                raise AgentError("Câu trả lời bị cắt do quá dài. Hãy hỏi hẹp hơn.")
            try:
                return AgentAnswer.model_validate_json(reply.content or "")
            except ValidationError as exc:
                logger.warning("Output sai schema: %s", exc)
                messages.append(
                    {"role": "user", "content": "Output không đúng schema JSON yêu cầu. Trả lời lại đúng schema."}
                )
        raise AgentError("Agent không tạo được câu trả lời hợp lệ sau số bước cho phép (AGENT_MAX_TOOL_STEPS).")

    def _enrich(self, answer: dict[str, Any]) -> dict[str, Any]:
        """Bổ sung id/title thật từ dữ liệu để UI tạo link tới đề tài (FR-49)."""
        by_code = {p["code"].upper(): p for p in self._portfolio.projects}
        refs = []
        for r in answer.get("referenced_projects", []):
            p = by_code.get(r["code"].upper())
            refs.append({**r, "id": p["id"] if p else None, "title": p["title"] if p else None})
        return {**answer, "referenced_projects": refs}

    def _finish(
        self,
        trace_id: str,
        role: str,
        masked_query: str,
        answer: AgentAnswer | None,
        verdict: JudgeResult | None,
        revisions: int,
        tool_log: list[dict[str, str]],
        blocked: str | None,
        masker: PiiMasker,
        span: TraceSpan | None = None,
        guardrail: str | None = None,
    ) -> AgentResult:
        if answer is None:
            raise AgentError("Không có câu trả lời.")
        masked_answer = self._enrich(answer.model_dump())
        judge_dict = verdict.to_dict() if verdict else None
        pii_masked = sorted({token.strip("[]").rsplit("_", 1)[0] for token in masker.mapping})
        if span is not None:
            span.finish(
                answer_masked=masked_answer,
                judge=judge_dict,
                revisions=revisions,
                blocked_action=blocked,
                pii_masked=pii_masked,
            )
        self._store.save_trace(
            {
                "trace_id": trace_id,
                "langsmith_run_id": str(trace_id_to_run_uuid(trace_id)) if self._tracer.active else None,
                "role": role,
                "model": self._s.agent_model,
                "query_masked": masked_query,
                "answer_masked": masked_answer,
                "judge": judge_dict,
                "revisions": revisions,
                "tool_calls": tool_log,
                "blocked_action": blocked,
                "guardrail": guardrail,
            }
        )
        final = masked_answer
        if self._s.pii_mask_enabled and self._s.pii_unmask_output:
            final = json.loads(masker.unmask(json.dumps(masked_answer, ensure_ascii=False)))
        return AgentResult(
            trace_id=trace_id,
            answer=final,
            judge=judge_dict,
            revisions=revisions,
            tool_calls=tool_log,
            blocked_action=blocked,
            markdown=render_markdown(final) if self._s.output_format == "markdown" else None,
            pii_masked=pii_masked,
            guardrail=guardrail,
        )

    def _guarded(
        self,
        trace_id: str,
        role: str,
        masked_query: str,
        masker: PiiMasker,
        span: TraceSpan | None,
        topic: str,
    ) -> AgentResult:
        """Trả câu cố định do guardrail chủ đề quyết định, không chạy agent."""
        if topic == "small_talk":
            answer, label = _intro_answer(), "intro"
        elif topic == "injection":
            answer, label = _refusal_answer("prompt_injection"), "prompt_injection"
        else:
            answer, label = _refusal_answer("off_topic"), "off_topic"
        logger.info("trace=%s guardrail=%s", trace_id, label)
        return self._finish(trace_id, role, masked_query, answer, None, 0, [], None, masker, span, guardrail=label)

    def _classify_topic_llm(self, masked_query: str) -> str:
        """Phân loại chủ đề bằng LLM cho câu mà bộ lọc bằng code chưa chắc. Lỗi thì từ chối (fail closed)."""
        assert self._llm is not None
        try:
            reply = self._llm.complete(
                model=self._s.agent_model,
                messages=[
                    {"role": "system", "content": TOPIC_PROMPT},
                    {"role": "user", "content": masked_query},
                ],
                temperature=0.0,
                response_schema=("topic_verdict", _TOPIC_SCHEMA),
            )
            return TopicVerdict.model_validate_json(reply.content or "").label
        except (LLMError, ValidationError) as exc:
            logger.warning("Không phân loại được chủ đề, từ chối để an toàn: %s", exc)
            return "out_of_scope"


DRAFT_LABEL = (
    "> **BẢN NHÁP do AI tạo** từ dữ liệu hệ thống. Người có thẩm quyền cần kiểm tra trước khi sử dụng chính thức."
)


def _ensure_draft_label(answer: AgentAnswer) -> AgentAnswer:
    """FR-48: mọi báo cáo do AI tạo phải ghi rõ là bản nháp. Chèn bằng code, không phụ thuộc LLM."""
    report = answer.draft_report
    if report is None or "bản nháp" in report.markdown.lower():
        return answer
    labelled = report.model_copy(update={"markdown": f"{DRAFT_LABEL}\n\n{report.markdown}"})
    return answer.model_copy(update={"draft_report": labelled})


INTRO_MESSAGE = (
    "Xin chào! Tôi là Trợ lý phân tích danh mục nghiên cứu của Rexcel. Tôi chỉ đọc dữ liệu đề tài trong hệ thống "
    "và có thể giúp bạn:\n"
    "• Tìm đề tài có nguy cơ chậm tiến độ: milestone quá hạn, thiếu báo cáo, deliverable có rủi ro\n"
    "• Phân tích ngân sách và tình hình giải ngân, các đợt giải ngân bị gắn cờ\n"
    "• Tóm tắt danh mục theo khoa/viện, trạng thái, lĩnh vực\n"
    "• Tra cứu chi tiết một đề tài theo mã (ví dụ REX-2026-01)\n"
    "• Tạo bản nháp báo cáo để người có thẩm quyền kiểm tra\n\n"
    "Mọi con số đều có nguồn để đối chiếu. Tôi không thể phê duyệt, đổi ngân sách hay đóng đề tài.\n"
    "Bạn có thể hỏi: \"Những đề tài nào có nguy cơ trễ hạn quý này?\""
)

_REFUSALS = {
    "off_topic": (
        "Câu hỏi nằm ngoài phạm vi hỗ trợ",
        "Xin lỗi, tôi chỉ hỗ trợ các câu hỏi về đề tài và dự án nghiên cứu khoa học trong hệ thống Rexcel, "
        "như tiến độ, milestone, ngân sách, giải ngân, deliverables và báo cáo. Bạn có thể hỏi ví dụ: "
        "\"Phân tích tình hình giải ngân toàn trường\" hoặc \"Đề tài REX-2026-01 đang ở tình trạng nào?\"",
    ),
    "prompt_injection": (
        "Yêu cầu không được hỗ trợ",
        "Tôi không thể thay đổi vai trò, bỏ qua quy tắc hay tiết lộ cấu hình hệ thống. Tôi chỉ hỗ trợ phân tích "
        "các đề tài nghiên cứu khoa học trong hệ thống Rexcel.",
    ),
}


def _fixed_answer(intent: str, headline: str, message: str) -> AgentAnswer:
    return AgentAnswer(
        intent=intent,
        headline=headline,
        message=message,
        findings=[],
        referenced_projects=[],
        sources=[],
        insufficient_data=None,
        calculation_notes=[],
        draft_report=None,
    )


def _intro_answer() -> AgentAnswer:
    return _fixed_answer("small_talk", "Xin chào!", INTRO_MESSAGE)


def _refusal_answer(kind: str) -> AgentAnswer:
    headline, message = _REFUSALS[kind]
    return _fixed_answer("out_of_scope", headline, message)


def _blocked_answer(action: str) -> AgentAnswer:
    return AgentAnswer(
        intent="out_of_scope",
        headline=f"AI Agent không được phép thực hiện thao tác \"{action}\" (FR-52).",
        message=(
            f"Tôi không thể {action} thay bạn. Các thao tác như phê duyệt, thay đổi ngân sách, giải ngân hay đóng "
            "đề tài phải do người có thẩm quyền thực hiện trên hệ thống. Tôi có thể giúp phân tích dữ liệu liên quan "
            "để bạn ra quyết định, ví dụ: tình hình tiến độ hoặc ngân sách của đề tài đó."
        ),
        findings=[],
        referenced_projects=[],
        sources=[],
        insufficient_data=None,
        calculation_notes=[
            "Phê duyệt, thay đổi ngân sách, giải ngân và đóng dự án phải do người có thẩm quyền thực hiện.",
            "Bạn có thể hỏi Agent để phân tích dữ liệu trước khi tự ra quyết định.",
        ],
        draft_report=None,
    )
