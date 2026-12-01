"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Database,
  FileSpreadsheet,
  Lock,
  RotateCw,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Wrench,
} from "lucide-react";
import {
  canAccessAiAgent,
  getDefaultRouteForRole,
  useRexcel,
} from "@/context/RexcelContext";
import { ROLE_META } from "@/mock/data";
import {
  AgentResponsePayload,
  runPortfolioAgent,
  SUGGESTED_PROMPTS,
} from "@/lib/aiAgentEngine";
import {
  AgentHealth,
  AgentRequestError,
  AgentUnavailableError,
  askAgent,
  checkAgentHealth,
  sendAgentFeedback,
} from "@/lib/agentClient";
import { AiFactOrPredictionBadge } from "@/components/ui/StatusBadge";
import { NativeDialog } from "@/components/ui/NativeDialog";

type AgentMode = "checking" | "live" | "offline";

interface ChatTurn {
  id: string;
  question: string;
  status: "thinking" | "done" | "error";
  stepIndex: number;
  response?: AgentResponsePayload;
  source?: "live" | "offline";
  traceId?: string;
  toolCalls?: string[];
  codeCheck?: { passed: boolean; issues: string[] };
  revisions?: number;
  errorMessage?: string;
  feedback?: "up" | "down";
  feedbackFormOpen?: boolean;
}

const AGENT_STEPS = [
  "Xác định loại dữ liệu cần truy vấn (Đề tài, Milestone, Ngân sách, Deliverables)",
  "Kiểm tra phạm vi phân quyền dữ liệu của người hỏi",
  "Truy xuất dữ liệu hệ thống & tính toán chỉ số",
];

const TOOL_LABELS: Record<string, string> = {
  get_portfolio_overview: "Tổng quan danh mục",
  list_projects: "Liệt kê đề tài",
  get_project_detail: "Chi tiết đề tài",
  find_at_risk_projects: "Tìm đề tài có rủi ro",
  analyze_budget: "Phân tích ngân sách",
};

export default function AiAssistantPage() {
  const { currentRole, currentUser, visibleProjects, switchRole, notify } =
    useRexcel();
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [agentMode, setAgentMode] = useState<AgentMode>("checking");
  const [health, setHealth] = useState<AgentHealth | null>(null);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>(
    {}
  );

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [activeReport, setActiveReport] = useState<{
    title: string;
    markdown: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const refreshHealth = useCallback(async () => {
    const result = await checkAgentHealth();
    setHealth(result);
    setAgentMode(result ? "live" : "offline");
    return result;
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  if (!canAccessAiAgent(currentRole)) {
    return (
      <div className="rexcel-card mx-auto max-w-2xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1EDFD] text-[#6B4FD8]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="font-display mt-4 text-xl font-bold text-[#1B1916]">
          AI Assistant chỉ dành cho Research Office &amp; Lãnh đạo trường
        </h1>
        <p className="mt-2 text-sm text-[#68635A]">
          Trợ lý phân tích danh mục phục vụ công tác giám sát cấp trường. Với vai
          trò{" "}
          <strong className="text-[#1B1916]">
            {ROLE_META[currentRole].shortLabel}
          </strong>
          , bạn có thể quản lý đề tài và hồ sơ học thuật tại không gian cá nhân.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={getDefaultRouteForRole(currentRole)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B1916] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Về không gian của tôi
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => switchRole("research_office")}
            className="cursor-pointer rounded-xl border border-[#E7DFD2] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B1916] hover:border-[#6B4FD8]"
          >
            Chuyển sang Research Office
          </button>
        </div>
      </div>
    );
  }

  const updateTurn = (turnId: string, patch: Partial<ChatTurn>) => {
    setTurns((prev) =>
      prev.map((t) => (t.id === turnId ? { ...t, ...patch } : t))
    );
  };

  const answerOffline = (turnId: string, question: string) => {
    updateTurn(turnId, {
      status: "done",
      stepIndex: 3,
      source: "offline",
      response: runPortfolioAgent(question, visibleProjects, currentRole),
    });
  };

  const askQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (turns.some((t) => t.status === "thinking")) return;

    const turnId = `turn-${Date.now()}`;
    setTurns((prev) => [
      ...prev,
      { id: turnId, question: trimmed, status: "thinking", stepIndex: 1 },
    ]);
    setInput("");

    const stepTimers = [1, 2].map((offset) =>
      window.setTimeout(
        () => updateTurn(turnId, { stepIndex: offset + 1 }),
        offset * 350
      )
    );

    try {
      const result = await askAgent(trimmed, currentRole, currentUser.id);
      setAgentMode("live");
      updateTurn(turnId, {
        status: "done",
        stepIndex: 3,
        source: "live",
        response: result.payload,
        traceId: result.traceId,
        toolCalls: result.toolCalls,
        codeCheck: result.codeCheck,
        revisions: result.revisions,
      });
    } catch (err) {
      if (err instanceof AgentUnavailableError) {
        setAgentMode("offline");
        setHealth(null);
        answerOffline(turnId, trimmed);
      } else {
        const message =
          err instanceof AgentRequestError
            ? err.message
            : "Agent gặp lỗi không xác định. Thử lại sau.";
        updateTurn(turnId, { status: "error", errorMessage: message });
      }
    } finally {
      stepTimers.forEach((t) => window.clearTimeout(t));
    }
  };

  const submitFeedback = async (turn: ChatTurn, rating: "up" | "down") => {
    if (!turn.traceId) return;
    const comment = rating === "down" ? feedbackDrafts[turn.id] : undefined;
    try {
      await sendAgentFeedback(turn.traceId, rating, comment);
      updateTurn(turn.id, { feedback: rating, feedbackFormOpen: false });
      notify(
        rating === "up"
          ? "Đã ghi nhận đánh giá tốt."
          : "Đã ghi nhận góp ý cải thiện."
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không gửi được đánh giá.");
    }
  };

  const handleOpenReport = (title: string, markdown: string) => {
    setActiveReport({ title, markdown });
    setCopied(false);
    setReportModalOpen(true);
  };

  const handleCopyMarkdown = async () => {
    if (!activeReport) return;
    try {
      await navigator.clipboard.writeText(activeReport.markdown);
      setCopied(true);
      notify("Đã sao chép bản nháp báo cáo dạng Markdown.");
    } catch {
      notify("Không thể truy cập clipboard trên trình duyệt này.");
    }
  };

  const isBusy = turns.some((t) => t.status === "thinking");

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <header className="rexcel-card overflow-hidden">
        <div className="flex flex-col gap-4 bg-[#1B1916] px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6B4FD8] text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold sm:text-xl">
                Trợ lý Phân tích Danh mục Nghiên cứu
              </h1>
              <p className="mt-0.5 text-xs text-white/75">
                Truy vấn số liệu thật trên{" "}
                <strong className="text-white">
                  {visibleProjects.length} đề tài
                </strong>{" "}
                · Góc nhìn{" "}
                <strong className="text-[#C8BAFA]">
                  {ROLE_META[currentRole].shortLabel}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AgentStatusPill
              mode={agentMode}
              health={health}
              onRetry={refreshHealth}
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/85">
              <Lock className="h-3 w-3 text-[#C8BAFA]" aria-hidden="true" />
              Chỉ đọc dữ liệu
            </span>
          </div>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Chat Stream + Composer */}
        <div className="flex flex-col gap-4 xl:col-span-8">
          {turns.length === 0 ? (
            <section className="rexcel-card p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1EDFD] text-[#6B4FD8]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#1B1916]">
                    Bắt đầu truy vấn danh mục
                  </h2>
                  <p className="mt-0.5 text-xs text-[#68635A]">
                    Hỏi bằng ngôn ngữ tự nhiên về tiến độ milestone, đề tài có
                    rủi ro trễ hạn, tỷ lệ giải ngân hoặc tạo bản nháp báo cáo
                    định kỳ.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.slice(0, 4).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void askQuestion(prompt)}
                    className="rexcel-card-hover cursor-pointer rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3.5 text-left text-xs font-medium leading-relaxed text-[#1B1916] hover:border-[#6B4FD8] hover:bg-[#F1EDFD]/40 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="space-y-4">
              {turns.map((turn) => (
                <article
                  key={turn.id}
                  className="rexcel-card space-y-4 p-5 sm:p-6"
                >
                  {/* User Question Bubble */}
                  <div className="flex justify-end">
                    <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-[#1B1916] px-4 py-2.5 text-sm font-medium text-white">
                      {turn.question}
                    </div>
                  </div>

                  {/* Thinking State ONLY while processing */}
                  {turn.status === "thinking" ? (
                    <div className="rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#6B4FD8]">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Đang xử lý truy vấn...
                      </div>
                      <ol className="mt-2 space-y-1.5 text-xs">
                        {AGENT_STEPS.map((stepLabel, idx) => {
                          const completed = turn.stepIndex > idx + 1;
                          const active = turn.stepIndex === idx + 1;
                          return (
                            <li
                              key={stepLabel}
                              className={`flex items-center gap-2 ${
                                completed
                                  ? "text-[#1D6B43]"
                                  : active
                                  ? "font-semibold text-[#6B4FD8]"
                                  : "text-[#68635A]"
                              }`}
                            >
                              <CheckCircle2
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  completed
                                    ? "text-[#1D6B43]"
                                    : active
                                    ? "text-[#6B4FD8]"
                                    : "text-[#E7DFD2]"
                                }`}
                                aria-hidden="true"
                              />
                              <span>{stepLabel}</span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ) : null}

                  {/* Error State */}
                  {turn.status === "error" ? (
                    <div className="flex items-start gap-2 rounded-xl border border-[#F2C4BA] bg-[#FBE4E0] p-3.5 text-sm text-[#A23A27]">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{turn.errorMessage}</span>
                    </div>
                  ) : null}

                  {/* Completed Answer */}
                  {turn.status === "done" && turn.response ? (
                    <div className="space-y-4">
                      <h2 className="font-display text-base font-bold text-[#1B1916] sm:text-lg">
                        {turn.response.headline}
                      </h2>

                      {/* Câu trả lời bằng lời: tóm tắt chung trước, chi tiết và nguồn ở bên dưới */}
                      {turn.response.message ? (
                        <p className="whitespace-pre-line text-sm leading-relaxed text-[#1B1916]">
                          {turn.response.message}
                        </p>
                      ) : null}

                      {/* Insufficient Data Callout */}
                      {turn.response.insufficientData ? (
                        <div className="rounded-xl border border-[#F6C89F] bg-[#FDE5CF]/55 p-4">
                          <div className="flex items-center gap-2 text-sm font-bold text-[#9A4E12]">
                            <AlertTriangle
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Dữ liệu chưa đủ để kết luận
                          </div>
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#1B1916]">
                            {turn.response.insufficientData.missingItems.map(
                              (m) => (
                                <li key={m}>{m}</li>
                              )
                            )}
                          </ul>
                          <p className="mt-2 text-xs text-[#68635A]">
                            {turn.response.insufficientData.explanation}
                          </p>
                        </div>
                      ) : null}

                      {/* Findings List */}
                      {turn.response.findings.length > 0 ? (
                        <div className="space-y-2">
                          {turn.response.findings.map((f, i) => (
                            <div
                              key={i}
                              className={`flex flex-col gap-2 rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3.5 border-l-4 sm:flex-row sm:items-start ${
                                f.kind === "fact"
                                  ? "border-l-[#1D6B43]"
                                  : "border-l-[#C9821F]"
                              }`}
                            >
                              <div className="shrink-0">
                                <AiFactOrPredictionBadge kind={f.kind} />
                              </div>
                              <p className="text-sm leading-relaxed text-[#1B1916]">
                                {f.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {/* Referenced Projects Grid */}
                      {turn.response.referencedProjects.length > 0 ? (
                        <div>
                          <div className="text-xs font-semibold text-[#68635A]">
                            Đề tài liên quan ({turn.response.referencedProjects.length})
                          </div>
                          <div className="mt-2 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                            {turn.response.referencedProjects.map((rp) => (
                              <Link
                                key={rp.id}
                                href={`/projects/${rp.id}`}
                                className="rexcel-card-hover group flex items-start justify-between gap-3 rounded-xl border border-[#E7DFD2] bg-white p-3.5"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="rounded bg-[#F1EDFD] px-2 py-0.5 text-xs font-bold text-[#6B4FD8]">
                                      {rp.code}
                                    </span>
                                    <span
                                      className={`text-[11px] font-semibold ${
                                        rp.severity === "high"
                                          ? "text-[#A23A27]"
                                          : rp.severity === "medium"
                                          ? "text-[#9A4E12]"
                                          : "text-[#1D6B43]"
                                      }`}
                                    >
                                      {rp.severity === "high"
                                        ? "Ưu tiên cao"
                                        : rp.severity === "medium"
                                        ? "Cần theo dõi"
                                        : "Tham chiếu"}
                                    </span>
                                  </div>
                                  <div className="mt-1 truncate text-sm font-bold text-[#1B1916] group-hover:text-[#6B4FD8]">
                                    {rp.title}
                                  </div>
                                  <div className="mt-0.5 text-xs text-[#68635A]">
                                    {rp.reason}
                                  </div>
                                </div>
                                <ArrowRight
                                  className="mt-1 h-4 w-4 shrink-0 text-[#68635A] group-hover:text-[#6B4FD8]"
                                  aria-hidden="true"
                                />
                              </Link>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {/* Only show inline warning if automatic check failed */}
                      {turn.codeCheck && !turn.codeCheck.passed ? (
                        <div className="rounded-xl border border-[#F6C89F] bg-[#FDE5CF]/70 p-3 text-xs text-[#9A4E12]">
                          <div className="flex items-center gap-1.5 font-bold">
                            <AlertTriangle
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            Cần đối chiếu lại một số chi tiết trước khi sử dụng
                          </div>
                          {turn.codeCheck.issues.length > 0 ? (
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                              {turn.codeCheck.issues.map((issue) => (
                                <li key={issue}>{issue}</li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      ) : null}

                      {/* Clean Compact Footer: Action Row + On-Demand Disclosure */}
                      <div className="space-y-2.5 border-t border-[#E7DFD2] pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {turn.response.sources.length > 0 ? (
                            <span className="text-xs text-[#68635A]">
                              Đối chiếu từ{" "}
                              <strong className="text-[#1B1916]">
                                {turn.response.sources.length} bản ghi
                              </strong>{" "}
                              hệ thống
                            </span>
                          ) : (
                            <span aria-hidden="true" />
                          )}

                          <div className="flex flex-wrap items-center gap-2">
                            {turn.source === "live" && turn.traceId ? (
                              <FeedbackButtons
                                turn={turn}
                                onUp={() => submitFeedback(turn, "up")}
                                onDownClick={() =>
                                  updateTurn(turn.id, {
                                    feedbackFormOpen: !turn.feedbackFormOpen,
                                  })
                                }
                              />
                            ) : null}

                            {turn.response.canGenerateReport ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenReport(
                                    turn.response!.draftReportTitle,
                                    turn.response!.draftReportMarkdown
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#6B4FD8] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B3FC8]"
                              >
                                <FileSpreadsheet
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Xem bản nháp báo cáo
                              </button>
                            ) : null}
                          </div>
                        </div>

                        {turn.feedbackFormOpen && !turn.feedback ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void submitFeedback(turn, "down");
                            }}
                            className="flex flex-col gap-2 rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-2.5 sm:flex-row sm:items-center"
                          >
                            <label
                              htmlFor={`fb-${turn.id}`}
                              className="sr-only"
                            >
                              Nội dung góp ý cho câu trả lời
                            </label>
                            <input
                              id={`fb-${turn.id}`}
                              value={feedbackDrafts[turn.id] ?? ""}
                              onChange={(e) =>
                                setFeedbackDrafts((prev) => ({
                                  ...prev,
                                  [turn.id]: e.target.value,
                                }))
                              }
                              placeholder="Điểm nào chưa chính xác hoặc còn thiếu?"
                              maxLength={1000}
                              className="w-full rounded-lg border border-[#E7DFD2] bg-white px-3 py-1.5 text-xs text-[#1B1916]"
                            />
                            <button
                              type="submit"
                              className="shrink-0 cursor-pointer rounded-lg bg-[#1B1916] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Gửi góp ý
                            </button>
                          </form>
                        ) : null}

                        {/* Secondary Technical Metadata tucked inside <details> */}
                        {(turn.response.sources.length > 0 ||
                          turn.response.calculationNotes.length > 0 ||
                          (turn.toolCalls && turn.toolCalls.length > 0)) ? (
                          <details className="group rounded-xl border border-[#E7DFD2] bg-[#F7F4EE]/70 px-3.5 py-2 text-xs text-[#68635A]">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold text-[#1B1916] hover:text-[#6B4FD8]">
                              <span className="inline-flex items-center gap-1.5">
                                <Database
                                  className="h-3.5 w-3.5 text-[#6B4FD8]"
                                  aria-hidden="true"
                                />
                                Chi tiết nguồn dữ liệu &amp; cách tính
                              </span>
                              <ChevronDown
                                className="h-3.5 w-3.5 shrink-0 text-[#68635A] transition-transform group-open:rotate-180"
                                aria-hidden="true"
                              />
                            </summary>

                            <div className="mt-2.5 space-y-2.5 border-t border-[#E7DFD2] pt-2.5">
                              {turn.toolCalls && turn.toolCalls.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Wrench
                                    className="h-3.5 w-3.5 text-[#6B4FD8]"
                                    aria-hidden="true"
                                  />
                                  <span className="font-semibold text-[#1B1916]">
                                    Công cụ truy vấn:
                                  </span>
                                  {turn.toolCalls.map((name, i) => (
                                    <span
                                      key={`${name}-${i}`}
                                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#1B1916] ring-1 ring-[#E7DFD2]"
                                    >
                                      {TOOL_LABELS[name] ?? name}
                                    </span>
                                  ))}
                                </div>
                              ) : null}

                              {turn.response.sources.length > 0 ? (
                                <div>
                                  <div className="font-semibold text-[#1B1916]">
                                    Bản ghi gốc đã đối chiếu:
                                  </div>
                                  <ul className="mt-1 list-disc space-y-1 pl-4">
                                    {turn.response.sources.map((src, i) => (
                                      <li key={`${src.projectCode}-${i}`}>
                                        <Link
                                          href={`/projects/${src.projectCode}`}
                                          className="font-semibold text-[#6B4FD8] hover:underline"
                                        >
                                          {src.projectCode}
                                        </Link>
                                        : {src.recordRef}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}

                              {turn.response.calculationNotes.length > 0 ? (
                                <div>
                                  <div className="font-semibold text-[#1B1916]">
                                    Quy tắc tính toán:
                                  </div>
                                  <ul className="mt-1 list-disc space-y-1 pl-4">
                                    {turn.response.calculationNotes.map(
                                      (note) => (
                                        <li key={note}>{note}</li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              ) : null}
                            </div>
                          </details>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}

          {/* Composer Card (Non-overlapping, clean flow) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askQuestion(input);
            }}
            className="rexcel-card p-3"
          >
            <label htmlFor="ai-prompt-input" className="sr-only">
              Đặt câu hỏi cho Trợ lý AI
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <textarea
                id="ai-prompt-input"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    void askQuestion(input);
                  }
                }}
                placeholder="Đặt câu hỏi về tiến độ đề tài, giải ngân ngân sách hoặc tạo bản nháp báo cáo..."
                className="w-full resize-none rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3.5 py-2.5 text-sm text-[#1B1916]"
              />
              <button
                type="submit"
                disabled={!input.trim() || isBusy}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6B4FD8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5B3FC8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {isBusy ? "Đang xử lý" : "Gửi"}
              </button>
            </div>
          </form>
        </div>

        {/* Right Sidebar: Clean Prompt Library & Concise Guardrails */}
        <aside className="xl:col-span-4">
          <div className="rexcel-card sticky top-20 space-y-5 p-5">
            <div>
              <h2 className="font-display text-sm font-bold text-[#1B1916]">
                Gợi ý câu hỏi nhanh
              </h2>
              <div className="mt-2.5 space-y-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void askQuestion(prompt)}
                    className="w-full cursor-pointer rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3 text-left text-xs font-medium leading-relaxed text-[#1B1916] transition-colors hover:border-[#6B4FD8] hover:bg-[#F1EDFD]/60 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E7DFD2] pt-4">
              <h3 className="font-display flex items-center gap-1.5 text-xs font-bold text-[#1B1916]">
                <ShieldCheck
                  className="h-4 w-4 text-[#1D6B43]"
                  aria-hidden="true"
                />
                Nguyên tắc minh bạch số liệu
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#68635A]">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B43]"
                    aria-hidden="true"
                  />
                  <span>Tách rõ Sự kiện thực tế và Dự đoán rủi ro</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B43]"
                    aria-hidden="true"
                  />
                  <span>Số liệu tính trực tiếp từ hệ thống, có nguồn đối chiếu</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B43]"
                    aria-hidden="true"
                  />
                  <span>Tự động ẩn thông tin định danh cá nhân khi xử lý</span>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* Formatted Draft Report Modal */}
      <NativeDialog
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title={activeReport?.title ?? "Bản nháp báo cáo"}
      >
        {activeReport ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F6C89F] bg-[#FDE5CF] p-3.5 text-xs text-[#9A4E12]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <strong>
                  Bản nháp do AI tổng hợp — cần người có thẩm quyền kiểm duyệt
                  trước khi ban hành chính thức.
                </strong>
              </div>
            </div>

            <div className="max-h-[420px] space-y-2 overflow-auto rounded-2xl border border-[#E7DFD2] bg-[#F7F4EE] p-5 text-sm leading-relaxed text-[#1B1916]">
              {activeReport.markdown.split("\n").map((line, idx) => {
                if (line.startsWith("# ")) {
                  return (
                    <h2
                      key={idx}
                      className="font-display text-base font-bold text-[#1B1916]"
                    >
                      {line.replace("# ", "")}
                    </h2>
                  );
                }
                if (line.startsWith("## ")) {
                  return (
                    <h3
                      key={idx}
                      className="font-display pt-2 text-sm font-bold text-[#6B4FD8]"
                    >
                      {line.replace("## ", "")}
                    </h3>
                  );
                }
                if (line.startsWith("> ")) {
                  return (
                    <p
                      key={idx}
                      className="rounded-lg bg-white px-3 py-2 text-xs text-[#68635A] ring-1 ring-[#E7DFD2]"
                    >
                      {line.replace("> ", "").replace(/\*\*/g, "")}
                    </p>
                  );
                }
                if (!line.trim()) return <div key={idx} className="h-1" />;
                return (
                  <p key={idx} className="text-xs leading-relaxed text-[#1B1916]">
                    {line.replace(/\*\*/g, "")}
                  </p>
                );
              })}
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E7DFD2] bg-white px-4 py-2 text-xs font-semibold text-[#1B1916] hover:bg-[#F7F4EE]"
              >
                {copied ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[#1D6B43]"
                      aria-hidden="true"
                    />
                    Đã sao chép
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Sao chép Markdown
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="cursor-pointer rounded-xl bg-[#1B1916] px-4 py-2 text-xs font-semibold text-white"
              >
                Đóng
              </button>
            </div>
          </div>
        ) : null}
      </NativeDialog>
    </div>
  );
}

function AgentStatusPill({
  mode,
  health,
  onRetry,
}: {
  mode: AgentMode;
  health: AgentHealth | null;
  onRetry: () => void;
}) {
  if (mode === "checking") {
    return (
      <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/70">
        Đang kiểm tra kết nối...
      </span>
    );
  }
  if (mode === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D8F1E3] px-3 py-1 text-xs font-semibold text-[#1D6B43]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#1D6B43]" aria-hidden="true" />
        AI trực tuyến · {health?.model ?? "LLM"}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onRetry}
      aria-label="Đang dùng dữ liệu cục bộ, nhấn để kết nối lại máy chủ AI"
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/85 transition-colors hover:bg-white/20"
    >
      <span>Chế độ dữ liệu cục bộ</span>
      <RotateCw className="h-3 w-3 text-[#C8BAFA]" aria-hidden="true" />
    </button>
  );
}

function FeedbackButtons({
  turn,
  onUp,
  onDownClick,
}: {
  turn: ChatTurn;
  onUp: () => void;
  onDownClick: () => void;
}) {
  if (turn.feedback) {
    return (
      <span className="text-xs font-medium text-[#68635A]">
        {turn.feedback === "up" ? "Đã đánh giá hữu ích" : "Đã ghi nhận góp ý"}
      </span>
    );
  }
  return (
    <div
      className="flex items-center gap-1"
      role="group"
      aria-label="Đánh giá câu trả lời"
    >
      <button
        type="button"
        onClick={onUp}
        aria-label="Câu trả lời tốt"
        className="cursor-pointer rounded-lg border border-[#E7DFD2] bg-white p-1.5 text-[#68635A] hover:border-[#1D6B43] hover:text-[#1D6B43]"
      >
        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onDownClick}
        aria-label="Câu trả lời chưa tốt"
        aria-expanded={Boolean(turn.feedbackFormOpen)}
        className="cursor-pointer rounded-lg border border-[#E7DFD2] bg-white p-1.5 text-[#68635A] hover:border-[#A23A27] hover:text-[#A23A27]"
      >
        <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
