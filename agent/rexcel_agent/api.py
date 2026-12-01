"""HTTP API của agent (FastAPI). Chạy: uvicorn rexcel_agent.api:app --app-dir agent --port 8000"""

from __future__ import annotations

import logging
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .agent import AgentError, PortfolioAgent
from .config import ConfigError, Settings, load_settings
from .data import ROLES, load_portfolio
from .feedback import FeedbackStore
from .llm import ChatLLM, LLMError, OpenAIChat
from .tracing import LangSmithTracer

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("rexcel_agent")


class ChatRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    role: Literal["research_office", "pi", "member", "leadership", "admin"] = "research_office"
    user_id: str | None = None


class FeedbackRequest(BaseModel):
    trace_id: str = Field(min_length=1, max_length=64)
    rating: Literal["up", "down"]
    comment: str | None = Field(default=None, max_length=1000)


def create_app(
    settings: Settings | None = None,
    llm: ChatLLM | None = None,
    tracer: LangSmithTracer | None = None,
) -> FastAPI:
    settings = settings or load_settings()
    portfolio = load_portfolio(settings.data_file)
    store = FeedbackStore(settings.feedback_dir)
    tracer = tracer or LangSmithTracer(settings)
    if llm is None and settings.has_api_key:
        llm = OpenAIChat(settings.openai_api_key, client_wrapper=tracer.wrap_openai_client)
    agent = PortfolioAgent(settings, portfolio, llm, store, tracer=tracer)

    app = FastAPI(title="Rexcel Portfolio Agent", version="0.1.0")
    app.state.agent = agent
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    @app.get("/health")
    def health() -> dict:
        return {
            "status": "ok",
            "llm_ready": llm is not None,
            "model": settings.agent_model,
            "answer_check": "code",
            "guardrails": ["forbidden_action", "prompt_injection", "topic", "pii_mask", "output_guard"],
            "enabled_tools": list(settings.enabled_tools),
            "output_format": settings.output_format,
            "pii": {"mask": settings.pii_mask_enabled, "mask_names": settings.pii_mask_names, "unmask_output": settings.pii_unmask_output},
            "langsmith": tracer.status(),
            "max_revisions": settings.max_revisions,
            "projects_loaded": len(portfolio.projects),
            "roles": list(ROLES),
        }

    @app.post("/agent/chat")
    def chat(req: ChatRequest) -> dict:
        try:
            return agent.ask(req.query, req.role, req.user_id).to_dict()
        except PermissionError as exc:
            raise HTTPException(status_code=403, detail=str(exc)) from exc
        except ConfigError as exc:  # phải đứng trước ValueError vì là lớp con của nó
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except LLMError as exc:
            raise HTTPException(status_code=503 if exc.retryable else 502, detail=str(exc)) from exc
        except AgentError as exc:
            logger.warning("Agent lỗi: %s", exc)
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    @app.post("/agent/feedback")
    def feedback(req: FeedbackRequest) -> dict:
        try:
            saved = store.save_feedback(req.trace_id, req.rating, req.comment)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=f"Không tìm thấy trace_id {req.trace_id}") from exc
        synced = tracer.send_feedback(req.trace_id, req.rating, req.comment)
        return {**saved, "langsmith_synced": synced}

    @app.get("/agent/feedback/stats")
    def feedback_stats() -> dict:
        return store.stats()

    return app


app = create_app()
