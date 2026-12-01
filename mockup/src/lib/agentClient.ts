// Client gọi Research Portfolio Intelligence Agent thật (Python FastAPI trong thư mục agent/).
// Kết quả được chuyển sang AgentResponsePayload để UI hiển thị giống engine mô phỏng.

import type { AgentResponsePayload } from "@/lib/aiAgentEngine";
import type { Role } from "@/types/rexcel";

export const AGENT_URL = (process.env.NEXT_PUBLIC_AGENT_URL ?? "http://localhost:8000").replace(/\/$/, "");
const CHAT_TIMEOUT_MS = 90_000;
const HEALTH_TIMEOUT_MS = 2_500;

/** Agent server không chạy / không kết nối được → UI chuyển sang chế độ mô phỏng. */
export class AgentUnavailableError extends Error {}

/** Agent server có chạy nhưng trả lỗi (thiếu key, sai quyền, OpenAI lỗi...). */
export class AgentRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export interface AgentHealth {
  model: string;
  llmReady: boolean;
}

export interface LiveAgentResult {
  traceId: string;
  payload: AgentResponsePayload;
  /** undefined khi guardrail trả câu cố định (chào hỏi, từ chối) nên không cần kiểm tra. */
  codeCheck?: { passed: boolean; issues: string[] };
  /** Guardrail đã can thiệp: intro | off_topic | prompt_injection | off_topic_output | prompt_leak_output */
  guardrail: string | null;
  toolCalls: string[];
  revisions: number;
  blockedAction: string | null;
}

// ---- Kiểu dữ liệu thô từ API (snake_case) ----
interface RawFinding {
  kind: "fact" | "prediction";
  text: string;
  project_code: string | null;
  reason: string | null;
}
interface RawAnswer {
  intent: string;
  headline: string;
  message?: string;
  findings: RawFinding[];
  referenced_projects: { code: string; reason: string; severity: "high" | "medium" | "info"; id: string | null; title: string | null }[];
  sources: { project_code: string; record_ref: string }[];
  insufficient_data: { missing_items: string[]; explanation: string } | null;
  calculation_notes: string[];
  draft_report: { title: string; markdown: string } | null;
}
interface RawChatResponse {
  trace_id: string;
  answer: RawAnswer;
  judge: { passed: boolean; issues: string[] } | null;
  tool_calls: { name: string; arguments: string }[];
  revisions: number;
  blocked_action: string | null;
  guardrail?: string | null;
}

const KNOWN_INTENTS: AgentResponsePayload["intent"][] = [
  "risk_summary",
  "budget_analysis",
  "insufficient_data",
  "faculty_summary",
  "general_overview",
];

function toPayload(answer: RawAnswer): AgentResponsePayload {
  const intent = (KNOWN_INTENTS as string[]).includes(answer.intent)
    ? (answer.intent as AgentResponsePayload["intent"])
    : "general_overview";
  return {
    intent,
    headline: answer.headline,
    message: answer.message,
    insufficientData: answer.insufficient_data
      ? { missingItems: answer.insufficient_data.missing_items, explanation: answer.insufficient_data.explanation }
      : undefined,
    findings: answer.findings.map((f) => ({
      kind: f.kind,
      // Dự đoán luôn kèm lý do để người đọc kiểm tra được (PRD 6.5)
      text: f.kind === "prediction" && f.reason ? `${f.text} — Lý do: ${f.reason}` : f.text,
      projectCode: f.project_code ?? undefined,
    })),
    referencedProjects: answer.referenced_projects.map((r) => ({
      id: r.id ?? r.code,
      code: r.code,
      title: r.title ?? r.code,
      reason: r.reason,
      severity: r.severity,
    })),
    sources: answer.sources.map((s) => ({ projectCode: s.project_code, projectTitle: s.project_code, recordRef: s.record_ref })),
    calculationNotes: answer.calculation_notes,
    draftReportTitle: answer.draft_report?.title ?? "",
    draftReportMarkdown: answer.draft_report?.markdown ?? "",
    canGenerateReport: Boolean(answer.draft_report),
  };
}

async function request(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${AGENT_URL}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new AgentUnavailableError(`Không kết nối được agent tại ${AGENT_URL}`);
  } finally {
    window.clearTimeout(timer);
  }
}

async function readError(res: Response): Promise<AgentRequestError> {
  let detail = `Agent trả lỗi ${res.status}`;
  try {
    const body = (await res.json()) as { detail?: unknown };
    if (typeof body.detail === "string") detail = body.detail;
  } catch {
    // body không phải JSON: giữ thông báo mặc định
  }
  return new AgentRequestError(detail, res.status);
}

export async function checkAgentHealth(): Promise<AgentHealth | null> {
  try {
    const res = await request("/health", { method: "GET" }, HEALTH_TIMEOUT_MS);
    if (!res.ok) return null;
    const body = (await res.json()) as { model?: string; llm_ready?: boolean };
    return { model: body.model ?? "?", llmReady: Boolean(body.llm_ready) };
  } catch {
    return null;
  }
}

export async function askAgent(query: string, role: Role, userId?: string): Promise<LiveAgentResult> {
  const res = await request(
    "/agent/chat",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, role, user_id: userId ?? null }),
    },
    CHAT_TIMEOUT_MS
  );
  if (!res.ok) throw await readError(res);
  const body = (await res.json()) as RawChatResponse;
  return {
    traceId: body.trace_id,
    payload: toPayload(body.answer),
    codeCheck: body.judge ? { passed: body.judge.passed, issues: body.judge.issues } : undefined,
    guardrail: body.guardrail ?? null,
    toolCalls: body.tool_calls.map((t) => t.name),
    revisions: body.revisions,
    blockedAction: body.blocked_action,
  };
}

export async function sendAgentFeedback(traceId: string, rating: "up" | "down", comment?: string): Promise<void> {
  const res = await request(
    "/agent/feedback",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trace_id: traceId, rating, comment: comment?.trim() || null }),
    },
    HEALTH_TIMEOUT_MS * 4
  );
  if (!res.ok) throw await readError(res);
}
