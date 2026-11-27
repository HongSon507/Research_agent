"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { useRexcel } from "@/context/RexcelContext";
import { formatVnd, getDisbursedTotal } from "@/mock/data";
import { ProjectStatusBadge } from "@/components/ui/StatusBadge";

type QueueTab = "proposals" | "closures";

export default function ApprovalsPage() {
  const {
    currentRole,
    projects,
    switchRole,
    reviewProject,
    reviewClosure,
  } = useRexcel();

  const [tab, setTab] = useState<QueueTab>("proposals");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const proposalQueue = useMemo(
    () =>
      projects.filter(
        (p) => p.status === "Submitted" || p.status === "Under Review"
      ),
    [projects]
  );

  const closureQueue = useMemo(
    () =>
      projects.filter(
        (p) => p.closureSubmission?.status === "pending_review"
      ),
    [projects]
  );

  const activeList = tab === "proposals" ? proposalQueue : closureQueue;
  const selectedProject =
    activeList.find((p) => p.id === selectedId) ?? activeList[0] ?? null;

  const canAct =
    currentRole === "research_office" || currentRole === "admin";

  const handleDecision = (
    decision: "approve" | "request_changes" | "reject"
  ) => {
    if (!selectedProject) return;
    if (
      (decision === "request_changes" || decision === "reject") &&
      decisionNote.trim().length < 5
    ) {
      setErrorMsg(
        "Vui lòng nhập lý do / nội dung cần bổ sung (tối thiểu 5 ký tự) trước khi gửi phản hồi."
      );
      return;
    }
    setErrorMsg(null);

    if (tab === "proposals") {
      reviewProject(selectedProject.id, decision, decisionNote);
    } else {
      reviewClosure(selectedProject.id, decision, decisionNote);
    }
    setDecisionNote("");
    setSelectedId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B1916] sm:text-3xl">
            Hàng chờ xét duyệt & Nghiệm thu
          </h1>
          <p className="mt-1 text-sm text-[#68635A]">
            Thẩm định hồ sơ đề tài mới (FR-09, FR-10) và kiểm tra hồ sơ tổng kết đóng dự án (FR-33, FR-34).
          </p>
        </div>
      </div>

      {!canAct ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#F6C89F] bg-[#FDE5CF]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-[#9A4E12]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Chế độ chỉ xem (FR-03):</strong> Chỉ vai trò{" "}
              <strong>Research Office</strong> hoặc <strong>Admin</strong> mới
              có quyền phê duyệt, yêu cầu bổ sung hoặc từ chối hồ sơ.
            </div>
          </div>
          <button
            type="button"
            onClick={() => switchRole("research_office")}
            className="shrink-0 cursor-pointer rounded-xl bg-[#2D6FCB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#235BAE]"
          >
            Chuyển sang Research Office
          </button>
        </div>
      ) : null}

      {/* Queue Tabs */}
      <div className="rexcel-card overflow-hidden">
        <div role="tablist" aria-label="Phân loại hàng chờ duyệt" className="tablist px-4 pt-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "proposals"}
            onClick={() => {
              setTab("proposals");
              setSelectedId(null);
              setErrorMsg(null);
            }}
          >
            Đề xuất đề tài mới ({proposalQueue.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "closures"}
            onClick={() => {
              setTab("closures");
              setSelectedId(null);
              setErrorMsg(null);
            }}
          >
            Hồ sơ tổng kết chờ nghiệm thu ({closureQueue.length})
          </button>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#EAE3D7] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left Master List */}
          <div className="p-4 lg:col-span-5">
            {activeList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#EAE3D7] bg-[#FBF8F3] p-6 text-center text-sm text-[#6A665E]">
                Không còn hồ sơ nào đang chờ xử lý trong mục này.
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeList.map((item) => {
                  const isSelected = selectedProject?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(item.id);
                        setErrorMsg(null);
                      }}
                      className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                        isSelected
                          ? "border-[#6B4FD8] bg-[#F1EDFD]/60"
                          : "border-[#EAE3D7] bg-[#FBF8F3] hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#6B4FD8]">
                          {item.code}
                        </span>
                        <ProjectStatusBadge status={item.status} />
                      </div>
                      <div className="mt-1.5 text-sm font-semibold text-[#22201C]">
                        {item.title}
                      </div>
                      <div className="mt-1 text-xs text-[#6A665E]">
                        PI: {item.piName} · {item.faculty}
                      </div>
                      <div className="mt-1 text-xs font-medium text-[#22201C] tabular-nums">
                        Ngân sách: {formatVnd(item.budgetApproved)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Detail Inspection */}
          <div className="p-6 lg:col-span-7">
            {!selectedProject ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-sm text-[#6A665E]">
                <ClipboardCheck className="h-8 w-8 text-[#EAE3D7]" aria-hidden="true" />
                <p className="mt-2">Chọn một hồ sơ ở danh sách bên trái để kiểm tra chi tiết.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#F4EFE6] px-2 py-0.5 text-xs font-bold">
                        {selectedProject.code}
                      </span>
                      <ProjectStatusBadge status={selectedProject.status} />
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-[#22201C]">
                      {selectedProject.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#6A665E]">
                      Chủ nhiệm: {selectedProject.piName} · {selectedProject.faculty} ·{" "}
                      {selectedProject.startDate} → {selectedProject.endDate}
                    </p>
                  </div>
                  <Link
                    href={`/projects/${selectedProject.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#EAE3D7] px-3 py-1.5 text-xs font-semibold text-[#22201C] hover:border-[#6B4FD8] hover:text-[#6B4FD8]"
                  >
                    Xem toàn bộ hồ sơ
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                  <div className="text-xs font-semibold text-[#6A665E]">
                    {tab === "closures"
                      ? "Tóm tắt báo cáo tổng kết từ PI"
                      : "Mô tả đề xuất nghiên cứu"}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#22201C]">
                    {tab === "closures"
                      ? selectedProject.closureSubmission?.summary
                      : selectedProject.description}
                  </p>
                </div>

                {/* Deliverables & Budget check */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#EAE3D7] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#22201C]">
                      <FileCheck2 className="h-4 w-4 text-[#1D6B43]" aria-hidden="true" />
                      Deliverables cam kết ({selectedProject.deliverables.length})
                    </div>
                    <ul className="mt-2.5 space-y-1.5 text-xs">
                      {selectedProject.deliverables.map((d) => (
                        <li key={d.id} className="flex items-start gap-2">
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              d.status === "completed"
                                ? "text-[#1D6B43]"
                                : "text-[#6A665E]"
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {d.title}{" "}
                            <span className="text-[#6A665E]">({d.status})</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#EAE3D7] p-4">
                    <div className="text-xs font-semibold text-[#22201C]">
                      Thông tin ngân sách & tài liệu
                    </div>
                    <div className="mt-2 space-y-1 text-xs text-[#6A665E] tabular-nums">
                      <div>
                        Dự toán / Đã cấp:{" "}
                        <strong className="text-[#22201C]">
                          {formatVnd(selectedProject.budgetApproved)}
                        </strong>
                      </div>
                      <div>
                        Đã giải ngân:{" "}
                        <strong className="text-[#1D6B43]">
                          {formatVnd(getDisbursedTotal(selectedProject))}
                        </strong>
                      </div>
                      <div>
                        Tài liệu đính kèm:{" "}
                        <strong className="text-[#22201C]">
                          {selectedProject.documents.length} tệp
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Decision Box */}
                <div className="rounded-xl border border-[#EAE3D7] bg-white p-4">
                  <label
                    htmlFor="approval-note"
                    className="block text-sm font-semibold text-[#22201C]"
                  >
                    Nhận xét thẩm định / Lý do phản hồi
                  </label>
                  <textarea
                    id="approval-note"
                    rows={3}
                    disabled={!canAct}
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Nhập ghi chú phê duyệt, nội dung cần PI bổ sung hoặc lý do từ chối..."
                    className="mt-1.5 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm text-[#22201C] disabled:opacity-60"
                  />

                  {errorMsg ? (
                    <div
                      role="alert"
                      className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#A23A27]"
                    >
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {errorMsg}
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => handleDecision("approve")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1D6B43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#165535] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {tab === "closures"
                        ? "Chấp nhận & Đóng đề tài"
                        : "Phê duyệt triển khai"}
                    </button>

                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => handleDecision("request_changes")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F6C89F] bg-[#FDE5CF] px-4 py-2 text-sm font-semibold text-[#9A4E12] hover:bg-[#FAD8B8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Yêu cầu bổ sung
                    </button>

                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => handleDecision("reject")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F4C2B9] bg-[#FBE4E0] px-4 py-2 text-sm font-semibold text-[#A23A27] hover:bg-[#F7CFC8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Từ chối
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
