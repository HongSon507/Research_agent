"use client";

import React, { useState } from "react";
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
  Send,
  ShieldCheck,
  Sparkles,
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
import { AiFactOrPredictionBadge } from "@/components/ui/StatusBadge";
import { NativeDialog } from "@/components/ui/NativeDialog";

interface ChatTurn {
  id: string;
  question: string;
  status: "thinking" | "done";
  stepIndex: number;
  response?: AgentResponsePayload;
}

const AGENT_STEPS = [
  "Xác định loại dữ liệu cần truy vấn (Dự án, Milestone, Ngân sách, Deliverables)",
  "Kiểm tra quyền truy cập dữ liệu của người hỏi (FR-51)",
  "Truy xuất dữ liệu thật & tính toán chỉ số từ backend (Không tự bịa số)",
];

export default function AiAssistantPage() {
  const { currentRole, visibleProjects, switchRole, notify } = useRexcel();
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>(() => [
    {
      id: "initial-demo",
      question: SUGGESTED_PROMPTS[0],
      status: "done",
      stepIndex: 3,
      response: runPortfolioAgent(
        SUGGESTED_PROMPTS[0],
        visibleProjects,
        currentRole
      ),
    },
  ]);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [activeReport, setActiveReport] = useState<{
    title: string;
    markdown: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!canAccessAiAgent(currentRole)) {
    return (
      <div className="rexcel-card mx-auto max-w-2xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1EDFD] text-[#6B4FD8]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="font-display mt-4 text-xl font-bold text-[#1B1916]">
          AI Assistant chỉ dành cho Research Office & Lãnh đạo trường
        </h1>
        <p className="mt-2 text-sm text-[#68635A]">
          Research Portfolio Intelligence Agent phục vụ công tác giám sát danh mục toàn trường (FR-43 → FR-52). Với vai trò{" "}
          <strong className="text-[#1B1916]">
            {ROLE_META[currentRole].shortLabel}
          </strong>
          , bạn có thể quản lý đề tài và tìm kiếm cơ hội hợp tác tại không gian cá nhân.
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

  const askQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const turnId = `turn-${Date.now()}`;
    setTurns((prev) => [
      ...prev,
      { id: turnId, question: trimmed, status: "thinking", stepIndex: 1 },
    ]);
    setInput("");

    window.setTimeout(() => {
      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, stepIndex: 2 } : t))
      );
    }, 120);

    window.setTimeout(() => {
      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, stepIndex: 3 } : t))
      );
    }, 240);

    window.setTimeout(() => {
      const payload = runPortfolioAgent(trimmed, visibleProjects, currentRole);
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId
            ? { ...t, status: "done", stepIndex: 3, response: payload }
            : t
        )
      );
    }, 360);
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

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="rexcel-card overflow-hidden">
        <div className="flex flex-col gap-4 bg-[#1B1916] p-6 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6B4FD8] text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold sm:text-2xl">
                  Research Portfolio Intelligence Agent
                </h1>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-[#C8BAFA]">
                  FR-43 → FR-52
                </span>
              </div>
              <p className="mt-1 text-sm text-white/75">
                Phân tích danh mục <strong className="text-white">{visibleProjects.length} đề tài</strong> toàn trường dưới góc nhìn{" "}
                <strong className="text-[#C8BAFA]">{ROLE_META[currentRole].shortLabel}</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs text-white/90">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#C8BAFA]" aria-hidden="true" />
            <span>Chỉ đọc dữ liệu · Không tự phê duyệt (FR-52)</span>
          </div>
        </div>
      </div>

      {/* 2-Column Studio Layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Conversation Feed */}
        <div className="space-y-5 xl:col-span-8">
          {turns.map((turn) => (
            <article key={turn.id} className="rexcel-card space-y-4 p-5 sm:p-6">
              <div className="flex items-start justify-end">
                <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-[#1B1916] px-4 py-3 text-sm font-medium text-white">
                  {turn.question}
                </div>
              </div>

              <div className="rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#6B4FD8]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {turn.status === "thinking"
                    ? "Agent đang xử lý truy vấn..."
                    : "Quy trình truy xuất dữ liệu đã hoàn tất"}
                </div>
                <ol className="mt-2 space-y-1.5 text-xs">
                  {AGENT_STEPS.map((stepLabel, idx) => {
                    const completed =
                      turn.status === "done" || turn.stepIndex > idx + 1;
                    const active =
                      turn.status === "thinking" && turn.stepIndex === idx + 1;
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

              {turn.status === "done" && turn.response ? (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#1B1916]">
                    {turn.response.headline}
                  </h2>

                  {turn.response.insufficientData ? (
                    <div className="rounded-xl border-2 border-dashed border-[#F6C89F] bg-[#FDE5CF]/55 p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#9A4E12]">
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        Dữ liệu chưa đủ để kết luận (FR-50)
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#1B1916]">
                        {turn.response.insufficientData.missingItems.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-[#68635A]">
                        {turn.response.insufficientData.explanation}
                      </p>
                    </div>
                  ) : null}

                  <div className="space-y-2.5">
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

                  {turn.response.referencedProjects.length > 0 ? (
                    <div>
                      <div className="text-xs font-semibold text-[#68635A]">
                        Dự án liên quan (click để mở hồ sơ chi tiết · FR-49):
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                        {turn.response.referencedProjects.map((rp) => (
                          <Link
                            key={rp.id}
                            href={`/projects/${rp.id}`}
                            className="rexcel-card-hover group flex items-start justify-between gap-3 rounded-xl border border-[#E7DFD2] bg-white p-3.5"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="rounded bg-[#F1EDFD] px-2 py-0.5 text-xs font-bold text-[#6B4FD8]">
                                  {rp.code}
                                </span>
                                <span
                                  className={`text-[11px] font-bold ${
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
                              <div className="mt-1 text-sm font-bold text-[#1B1916] group-hover:text-[#6B4FD8]">
                                {rp.title}
                              </div>
                              <div className="mt-1 text-xs text-[#68635A]">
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7DFD2] pt-3">
                    <details className="group text-xs text-[#68635A]">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-bold text-[#1B1916] hover:text-[#6B4FD8]">
                        <Database className="h-3.5 w-3.5" aria-hidden="true" />
                        Nguồn dữ liệu tham chiếu ({turn.response.sources.length} bản ghi)
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </summary>
                      <div className="mt-2.5 space-y-2 rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3">
                        <div className="font-bold text-[#1B1916]">
                          Bản ghi gốc đã truy xuất:
                        </div>
                        <ul className="list-disc space-y-1 pl-4">
                          {turn.response.sources.map((src) => (
                            <li key={src.projectCode}>
                              <Link
                                href={`/projects/${src.projectCode}`}
                                className="font-bold text-[#6B4FD8] hover:underline"
                              >
                                {src.projectCode}
                              </Link>
                              : {src.recordRef}
                            </li>
                          ))}
                        </ul>
                        <div className="pt-1 font-bold text-[#1B1916]">
                          Logic tính toán backend:
                        </div>
                        <ul className="list-disc space-y-1 pl-4">
                          {turn.response.calculationNotes.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    </details>

                    {turn.response.canGenerateReport ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenReport(
                            turn.response!.draftReportTitle,
                            turn.response!.draftReportMarkdown
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6B4FD8] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#5B3FC8]"
                      >
                        <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                        Tạo bản nháp báo cáo (FR-48)
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </article>
          ))}

          {/* Sticky Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(input);
            }}
            className="rexcel-card sticky bottom-4 p-3"
          >
            <label htmlFor="ai-prompt-input" className="sr-only">
              Đặt câu hỏi bằng ngôn ngữ tự nhiên cho AI Agent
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
                    askQuestion(input);
                  }
                }}
                placeholder="Nhập câu hỏi về tiến độ, milestone quá hạn, ngân sách giải ngân hoặc yêu cầu tổng hợp báo cáo..."
                className="w-full resize-none rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3.5 py-2.5 text-sm text-[#1B1916]"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6B4FD8] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#5B3FC8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Gửi
              </button>
            </div>
          </form>
        </div>

        {/* Sticky Sidebar: Suggested Prompts & PRD 6.5 Guardrails */}
        <aside className="space-y-4 xl:col-span-4">
          <div className="rexcel-card sticky top-20 space-y-5 p-5">
            <div>
              <h2 className="font-display text-sm font-bold text-[#1B1916]">
                Câu hỏi mẫu kiểm thử (PRD 4.8 & FR-50)
              </h2>
              <p className="mt-0.5 text-xs text-[#68635A]">
                Chọn nhanh để kiểm tra kịch bản phân tích rủi ro, ngân sách và thiếu dữ liệu.
              </p>
              <div className="mt-3 space-y-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => askQuestion(prompt)}
                    className="w-full cursor-pointer rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3 text-left text-xs font-medium text-[#1B1916] transition-colors hover:border-[#6B4FD8] hover:bg-[#F1EDFD]/60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E7DFD2] pt-4">
              <h3 className="font-display flex items-center gap-1.5 text-xs font-bold text-[#1B1916]">
                <ShieldCheck className="h-4 w-4 text-[#1D6B43]" aria-hidden="true" />
                Nguyên tắc tin cậy AI (PRD 6.5)
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs text-[#68635A]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B43]" aria-hidden="true" />
                  <span>Tách biệt nhãn Sự kiện và Dự đoán rủi ro</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B43]" aria-hidden="true" />
                  <span>Mọi con số đều tính bằng logic backend, có nguồn tham chiếu</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B43]" aria-hidden="true" />
                  <span>Báo rõ khi dữ liệu chưa đủ để kết luận (FR-50)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B43]" aria-hidden="true" />
                  <span>Báo cáo là bản nháp, người duyệt trước khi dùng</span>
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
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <strong>
                  Bản nháp do AI tạo, cần kiểm tra trước khi dùng chính thức (FR-48, PRD 6.5).
                </strong>{" "}
                Mọi số liệu được trích xuất từ hệ thống Rexcel tại thời điểm hiện tại.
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
                    <Check className="h-3.5 w-3.5 text-[#1D6B43]" aria-hidden="true" />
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
                Đóng bản nháp
              </button>
            </div>
          </div>
        ) : null}
      </NativeDialog>
    </div>
  );
}
