"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileCheck2,
  FileText,
  Globe2,
  History,
  Plus,
  Send,
  Upload,
  Users,
  Wallet,
} from "lucide-react";
import { useRexcel } from "@/context/RexcelContext";
import { formatVnd, getDisbursedTotal } from "@/mock/data";
import {
  DeliverableStatus,
  DisbursementStatus,
  Milestone,
  MilestoneStatus,
  ProjectDocument,
  ProjectStatus,
} from "@/types/rexcel";
import {
  MilestoneStatusBadge,
  ProjectStatusBadge,
  RoleBadge,
} from "@/components/ui/StatusBadge";
import { NativeDialog } from "@/components/ui/NativeDialog";

type TabId =
  | "overview"
  | "milestones"
  | "budget"
  | "outputs"
  | "documents"
  | "history";

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Tổng quan" },
  { id: "milestones", label: "Milestones" },
  { id: "budget", label: "Ngân sách & Giải ngân" },
  { id: "outputs", label: "Kết quả đầu ra & Công bố" },
  { id: "documents", label: "Tài liệu minh chứng" },
  { id: "history", label: "Lịch sử (Audit log)" },
];

const LIFECYCLE_STEPS: ProjectStatus[] = [
  "Draft",
  "Submitted",
  "Under Review",
  "Approved",
  "In Progress",
  "Completed",
];

export default function ProjectDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[#EAE3D7] bg-white p-8 text-sm text-[#6A665E]">
          Đang tải chi tiết đề tài...
        </div>
      }
    >
      <ProjectDetailContent />
    </Suspense>
  );
}

function ProjectDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const {
    currentRole,
    currentUser,
    projects,
    submitDraftProject,
    addMilestone,
    updateMilestone,
    addDisbursement,
    updateDeliverable,
    addPublication,
    uploadDocument,
    submitClosure,
    toggleProjectRecruiting,
  } = useRexcel();

  const project = useMemo(
    () => projects.find((p) => p.id === params.id),
    [projects, params.id]
  );

  const initialTab = (searchParams.get("tab") as TabId | null) ?? "overview";
  const [activeTab, setActiveTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const qTab = searchParams.get("tab") as TabId | null;
    if (qTab && TABS.some((t) => t.id === qTab)) {
      setActiveTab(qTab);
    }
  }, [searchParams]);

  // Modals state
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msDue, setMsDue] = useState("2026-12-20");
  const [msAssignee, setMsAssignee] = useState("ThS. Nguyễn Minh Khôi");

  const [disbModalOpen, setDisbModalOpen] = useState(false);
  const [disbName, setDisbName] = useState("");
  const [disbAmount, setDisbAmount] = useState("100");
  const [disbDate, setDisbDate] = useState("2026-11-28");
  const [disbDoc, setDisbDoc] = useState("Chung_tu_giai_ngan_bo_sung.pdf");

  const [pubModalOpen, setPubModalOpen] = useState(false);
  const [pubTitle, setPubTitle] = useState("");
  const [pubAuthors, setPubAuthors] = useState("");
  const [pubVenue, setPubVenue] = useState("");
  const [pubYear, setPubYear] = useState("2026");
  const [pubDoi, setPubDoi] = useState("10.1109/REXCEL.2026.001");

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docName, setDocName] = useState("Bao_cao_tien_do_Q4_2026.pdf");
  const [docCategory, setDocCategory] =
    useState<ProjectDocument["category"]>("Báo cáo tiến độ");

  const [closureModalOpen, setClosureModalOpen] = useState(false);
  const [closureSummary, setClosureSummary] = useState("");

  if (!project) {
    return (
      <div className="rounded-2xl border border-[#EAE3D7] bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-[#22201C]">
          Không tìm thấy đề tài
        </h1>
        <p className="mt-2 text-sm text-[#6A665E]">
          Mã đề tài &ldquo;{params.id}&rdquo; không tồn tại trong hệ thống.
        </p>
        <Link
          href="/projects"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#22201C] px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  const canManageProject =
    currentRole === "admin" ||
    (currentRole === "pi" &&
      (project.piId === currentUser.id ||
        project.members.includes(currentUser.name)));
  const canUpdateProgress =
    canManageProject ||
    (currentRole === "member" && project.members.includes(currentUser.name));
  const canManageBudget =
    currentRole === "research_office" || currentRole === "admin" || canManageProject;

  const disbursedTotal = getDisbursedTotal(project);
  const remainingBudget = Math.max(0, project.budgetApproved - disbursedTotal);
  const disbursedPct =
    project.budgetApproved > 0
      ? Math.round((disbursedTotal / project.budgetApproved) * 100)
      : 0;

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex = index;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = TABS.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const nextTab = TABS[nextIndex];
    setActiveTab(nextTab.id);
    const el = tabRefs.current[nextTab.id];
    el?.focus();
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const currentStepIdx = LIFECYCLE_STEPS.indexOf(
    project.status === "Rejected"
      ? "Under Review"
      : project.status === "Closed"
      ? "Completed"
      : project.status
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6A665E] hover:text-[#22201C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Danh sách đề tài
        </Link>

        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-lg bg-[#F2ECE2] px-2.5 py-1 text-xs font-bold text-[#1B1916]">
                {project.code}
              </span>
              <ProjectStatusBadge status={project.status} />
              {project.recruitingMembers ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2.5 py-0.5 text-xs font-semibold text-[#C9821F]">
                  <Users className="h-3 w-3" aria-hidden="true" />
                  Đang tuyển thành viên
                </span>
              ) : null}
              {project.openForInternationalCollab ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F1EDFD] px-2.5 py-0.5 text-xs font-semibold text-[#6B4FD8]">
                  <Globe2 className="h-3 w-3" aria-hidden="true" />
                  Công khai kết nối quốc tế
                </span>
              ) : null}
              <span className="text-xs text-[#68635A]">{project.faculty}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold leading-snug text-[#22201C]">
              {project.title}
            </h1>
            <p className="mt-1 text-sm text-[#6A665E]">
              Chủ nhiệm (PI): <strong className="text-[#22201C]">{project.piName}</strong> · Lĩnh vực: {project.domain}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canManageProject ? (
              <button
                type="button"
                onClick={() => toggleProjectRecruiting(project.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                  project.recruitingMembers
                    ? "border-[#F3D39E] bg-[#FDF3E3] text-[#C9821F]"
                    : "border-[#E7DFD2] bg-white text-[#68635A]"
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {project.recruitingMembers
                  ? "Đang mở tuyển thành viên"
                  : "Bật tuyển thành viên"}
              </button>
            ) : null}
            {project.status === "Draft" && canManageProject ? (
              <button
                type="button"
                onClick={() => submitDraftProject(project.id)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6B4FD8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5B3FC8]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Gửi xét duyệt
              </button>
            ) : null}

            {project.status === "In Progress" &&
            canManageProject &&
            project.closureSubmission?.status !== "pending_review" ? (
              <button
                type="button"
                onClick={() => setClosureModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1D6B43] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#165535]"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                Gửi báo cáo tổng kết (FR-32)
              </button>
            ) : null}

            {(project.status === "Submitted" ||
              project.status === "Under Review" ||
              project.closureSubmission?.status === "pending_review") &&
            currentRole === "research_office" ? (
              <Link
                href="/approvals"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2D6FCB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#235BAE]"
              >
                Xử lý trong Hàng chờ duyệt
              </Link>
            ) : null}
          </div>
        </div>

        {/* Lifecycle Stepper (PRD 4.2) */}
        <div className="mt-5 overflow-x-auto rounded-2xl border border-[#EAE3D7] bg-white px-4 py-3">
          <ol className="flex min-w-[540px] items-center justify-between gap-2 text-xs">
            {LIFECYCLE_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <li
                  key={step}
                  className={`flex flex-1 items-center gap-2 ${
                    idx < LIFECYCLE_STEPS.length - 1 ? "after:h-px after:flex-1 after:bg-[#EAE3D7]" : ""
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      project.status === "Rejected" && isCurrent
                        ? "bg-[#FBE4E0] text-[#A23A27] ring-1 ring-[#A23A27]"
                        : isCurrent
                        ? "bg-[#6B4FD8] text-white"
                        : reached
                        ? "bg-[#D8F1E3] text-[#1D6B43]"
                        : "bg-[#F4EFE6] text-[#6A665E]"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span
                    className={`whitespace-nowrap ${
                      isCurrent
                        ? "font-semibold text-[#22201C]"
                        : "text-[#6A665E]"
                    }`}
                  >
                    {project.status === "Rejected" && isCurrent ? "Rejected" : step}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Tabs Container */}
      <div className="rounded-2xl border border-[#EAE3D7] bg-white">
        <div
          role="tablist"
          aria-label="Chi tiết đề tài nghiên cứu"
          className="tablist px-4 pt-1"
        >
          {TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  setActiveTab(tab.id);
                  tabRefs.current[tab.id]?.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  });
                }}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Panel 1: Tổng quan */}
        <div
          role="tabpanel"
          id="panel-overview"
          aria-labelledby="tab-overview"
          hidden={activeTab !== "overview"}
          tabIndex={activeTab === "overview" ? 0 : undefined}
        >
          <div className="space-y-6 p-6">
            {project.reviewNote ? (
              <div className="rounded-xl border border-[#F6C89F] bg-[#FDE5CF]/60 p-4 text-sm text-[#9A4E12]">
                <strong>Ghi chú xét duyệt gần nhất:</strong> {project.reviewNote}
              </div>
            ) : null}

            {project.closureSubmission ? (
              <div className="rounded-xl border border-[#B2E1C7] bg-[#D8F1E3]/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#1D6B43]">
                    Hồ sơ tổng kết & nghiệm thu ({project.closureSubmission.status})
                  </div>
                  <span className="text-xs text-[#6A665E]">
                    Ngày gửi: {project.closureSubmission.submittedAt}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#22201C]">
                  {project.closureSubmission.summary}
                </p>
                {project.closureSubmission.reviewerNote ? (
                  <p className="mt-2 text-xs font-medium text-[#1D6B43]">
                    Phản hồi của Research Office: {project.closureSubmission.reviewerNote}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <h2 className="text-base font-semibold text-[#22201C]">
                Mô tả đề tài
              </h2>
              <p className="mt-2 max-w-[75ch] text-sm leading-relaxed text-[#22201C]">
                {project.description}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                <div className="flex items-center gap-2 text-xs text-[#6A665E]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Thời gian thực hiện
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[#22201C] tabular-nums">
                  {project.startDate} → {project.endDate}
                </div>
              </div>
              <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                <div className="flex items-center gap-2 text-xs text-[#6A665E]">
                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                  Ngân sách phê duyệt
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[#22201C] tabular-nums">
                  {formatVnd(project.budgetApproved)}
                </div>
              </div>
              <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                <div className="flex items-center gap-2 text-xs text-[#6A665E]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Milestones hoàn thành
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[#22201C] tabular-nums">
                  {project.milestones.filter((m) => m.status === "completed").length} /{" "}
                  {project.milestones.length}
                </div>
              </div>
              <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                <div className="flex items-center gap-2 text-xs text-[#6A665E]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Deliverables & Công bố
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[#22201C] tabular-nums">
                  {project.deliverables.length} deliverables · {project.publications.length} bài báo
                </div>
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#22201C]">
                <Users className="h-4 w-4 text-[#6A665E]" aria-hidden="true" />
                Thành viên tham gia ({project.members.length})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {project.members.map((member) => (
                  <span
                    key={member}
                    className="inline-flex items-center gap-2 rounded-full border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-1 text-xs font-medium text-[#22201C]"
                  >
                    {member}
                    {member === project.piName ? (
                      <span className="rounded bg-[#FDF3E3] px-1.5 py-0.5 text-[10px] font-bold text-[#C9821F]">
                        PI
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Panel 2: Milestones (FR-19 -> FR-25) */}
        <div
          role="tabpanel"
          id="panel-milestones"
          aria-labelledby="tab-milestones"
          hidden={activeTab !== "milestones"}
          tabIndex={activeTab === "milestones" ? 0 : undefined}
        >
          <div className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#22201C]">
                  Milestones & Tiến độ thực hiện (FR-19 → FR-25)
                </h2>
                <p className="text-xs text-[#6A665E]">
                  Thành viên và PI có thể cập nhật phần trăm tiến độ và đánh dấu hoàn thành kèm minh chứng.
                </p>
              </div>
              {canManageProject ? (
                <button
                  type="button"
                  onClick={() => setMilestoneModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#22201C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A3730]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Thêm milestone
                </button>
              ) : null}
            </div>

            {project.milestones.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#EAE3D7] bg-[#FBF8F3] p-6 text-center text-sm text-[#6A665E]">
                Chưa có milestone nào được tạo cho đề tài này.
              </div>
            ) : (
              <div className="space-y-3">
                {project.milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className={`rounded-xl border p-4 ${
                      ms.status === "overdue"
                        ? "border-[#F4C2B9] bg-[#FBE4E0]/30"
                        : "border-[#EAE3D7] bg-[#FBF8F3]"
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#22201C]">
                            {ms.title}
                          </h3>
                          <MilestoneStatusBadge
                            status={ms.status}
                            daysOverdue={ms.daysOverdue}
                          />
                        </div>
                        <p className="mt-1 text-xs text-[#6A665E]">
                          {ms.description}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#6A665E]">
                          <span>
                            Phụ trách: <strong className="text-[#22201C]">{ms.assignee}</strong>
                          </span>
                          <span>
                            Hạn hoàn thành: <strong className="text-[#22201C]">{ms.dueDate}</strong>
                          </span>
                          {ms.evidenceName ? (
                            <span className="text-[#1D6B43]">
                              Minh chứng: {ms.evidenceName}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className="text-sm font-bold text-[#22201C] tabular-nums">
                          {ms.progressPercent}%
                        </span>
                        {canUpdateProgress ? (
                          <div className="flex items-center gap-2">
                            <label htmlFor={`ms-status-${ms.id}`} className="sr-only">
                              Trạng thái {ms.title}
                            </label>
                            <select
                              id={`ms-status-${ms.id}`}
                              value={ms.status}
                              onChange={(e) => {
                                const next = e.target.value as MilestoneStatus;
                                updateMilestone(project.id, ms.id, {
                                  status: next,
                                  progressPercent:
                                    next === "completed"
                                      ? 100
                                      : next === "pending"
                                      ? 0
                                      : ms.progressPercent,
                                  daysOverdue: next === "overdue" ? ms.daysOverdue ?? 15 : 0,
                                  evidenceName:
                                    next === "completed" && !ms.evidenceName
                                      ? `Minh_chung_${ms.id}.pdf`
                                      : ms.evidenceName,
                                });
                              }}
                              className="rounded-lg border border-[#EAE3D7] bg-white px-2.5 py-1 text-xs font-medium text-[#22201C]"
                            >
                              <option value="pending">Chưa bắt đầu</option>
                              <option value="in_progress">Đang thực hiện</option>
                              <option value="overdue">Quá hạn</option>
                              <option value="completed">Hoàn thành</option>
                            </select>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE3D7]">
                      <div
                        className={`h-full rounded-full ${
                          ms.status === "overdue"
                            ? "bg-[#A23A27]"
                            : ms.status === "completed"
                            ? "bg-[#1D6B43]"
                            : "bg-[#6B4FD8]"
                        }`}
                        style={{ width: `${ms.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Panel 3: Ngân sách & Giải ngân (FR-13 -> FR-18) */}
        <div
          role="tabpanel"
          id="panel-budget"
          aria-labelledby="tab-budget"
          hidden={activeTab !== "budget"}
          tabIndex={activeTab === "budget" ? 0 : undefined}
        >
          <div className="space-y-5 p-6">
            {project.budgetAnomalyNote ? (
              <div className="flex items-start gap-3 rounded-xl border border-[#F6C89F] bg-[#FDE5CF] p-4 text-sm text-[#9A4E12]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-semibold">
                    Cảnh báo dữ liệu ngân sách bất thường (FR-18)
                  </div>
                  <p className="mt-0.5 text-xs">{project.budgetAnomalyNote}</p>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                <div className="text-xs text-[#6A665E]">Ngân sách được cấp</div>
                <div className="mt-1 text-xl font-bold text-[#22201C] tabular-nums">
                  {formatVnd(project.budgetApproved)}
                </div>
              </div>
              <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                <div className="text-xs text-[#6A665E]">Đã giải ngân ({disbursedPct}%)</div>
                <div className="mt-1 text-xl font-bold text-[#1D6B43] tabular-nums">
                  {formatVnd(disbursedTotal)}
                </div>
              </div>
              <div className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4">
                <div className="text-xs text-[#6A665E]">Ngân sách còn lại</div>
                <div className="mt-1 text-xl font-bold text-[#2D6FCB] tabular-nums">
                  {formatVnd(remainingBudget)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h2 id="disb-table-heading" className="text-base font-semibold text-[#22201C]">
                Các đợt giải ngân ({project.disbursements.length})
              </h2>
              {canManageBudget ? (
                <button
                  type="button"
                  onClick={() => setDisbModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#22201C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A3730]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Thêm đợt giải ngân
                </button>
              ) : null}
            </div>

            <div tabIndex={0} role="region" aria-labelledby="disb-table-heading" className="table-wrapper">
              <table className="rexcel-table text-left text-sm">
                <thead>
                  <tr className="text-xs font-semibold text-[#6A665E]">
                    <th className="rounded-tl-xl px-3.5 py-2.5">Đợt giải ngân</th>
                    <th className="px-3.5 py-2.5">Số tiền</th>
                    <th className="px-3.5 py-2.5">Ngày</th>
                    <th className="px-3.5 py-2.5">Chứng từ</th>
                    <th className="rounded-tr-xl px-3.5 py-2.5">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE3D7]">
                  {project.disbursements.map((d) => (
                    <tr key={d.id}>
                      <th className="px-3.5 py-3 font-medium text-[#22201C]">
                        {d.trancheName}
                        {d.warningNote ? (
                          <div className="mt-0.5 text-xs font-normal text-[#A23A27]">
                            {d.warningNote}
                          </div>
                        ) : null}
                      </th>
                      <td data-label="Số tiền" className="whitespace-nowrap px-3.5 py-3 font-semibold tabular-nums">
                        {formatVnd(d.amount)}
                      </td>
                      <td data-label="Ngày" className="whitespace-nowrap px-3.5 py-3 text-xs text-[#6A665E]">
                        {d.date}
                      </td>
                      <td data-label="Chứng từ" className="px-3.5 py-3 text-xs text-[#6A665E]">
                        {d.documentName ?? "Chưa có chứng từ"}
                      </td>
                      <td data-label="Trạng thái" className="whitespace-nowrap px-3.5 py-3">
                        <DisbursementBadge status={d.status} />
                      </td>
                    </tr>
                  ))}
                  {project.disbursements.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3.5 py-6 text-center text-xs text-[#6A665E]">
                        Chưa có đợt giải ngân nào được ghi nhận.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Panel 4: Kết quả đầu ra & Công bố (FR-26 -> FR-31) */}
        <div
          role="tabpanel"
          id="panel-outputs"
          aria-labelledby="tab-outputs"
          hidden={activeTab !== "outputs"}
          tabIndex={activeTab === "outputs" ? 0 : undefined}
        >
          <div className="space-y-6 p-6">
            <div>
              <h2 className="text-base font-semibold text-[#22201C]">
                Deliverables đã cam kết ({project.deliverables.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {project.deliverables.map((del) => (
                  <div
                    key={del.id}
                    className="flex flex-col gap-3 rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#22201C]">
                          {del.title}
                        </span>
                        {del.isKey ? (
                          <span className="rounded bg-[#F1EDFD] px-2 py-0.5 text-[11px] font-semibold text-[#6B4FD8]">
                            Deliverable quan trọng
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 text-xs text-[#6A665E]">
                        Loại: {del.type} · Hạn: {del.dueDate}
                        {del.evidenceName ? ` · Minh chứng: ${del.evidenceName}` : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {canUpdateProgress ? (
                        <select
                          aria-label={`Trạng thái ${del.title}`}
                          value={del.status}
                          onChange={(e) =>
                            updateDeliverable(
                              project.id,
                              del.id,
                              e.target.value as DeliverableStatus
                            )
                          }
                          className="rounded-lg border border-[#EAE3D7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#22201C]"
                        >
                          <option value="in_progress">Đang thực hiện</option>
                          <option value="at_risk">Có nguy cơ chậm</option>
                          <option value="completed">Đã hoàn thành</option>
                        </select>
                      ) : (
                        <span className="rounded-full border border-[#EAE3D7] bg-white px-2.5 py-1 text-xs font-medium">
                          {del.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <h2 id="pub-table-heading" className="text-base font-semibold text-[#22201C]">
                  Công bố khoa học liên quan ({project.publications.length})
                </h2>
                {canManageProject ? (
                  <button
                    type="button"
                    onClick={() => setPubModalOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#22201C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A3730]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Thêm công bố
                  </button>
                ) : null}
              </div>

              <div tabIndex={0} role="region" aria-labelledby="pub-table-heading" className="table-wrapper mt-3">
                <table className="rexcel-table text-left text-sm">
                  <thead>
                    <tr className="text-xs font-semibold text-[#6A665E]">
                      <th className="rounded-tl-xl px-3.5 py-2.5">Tên bài báo</th>
                      <th className="px-3.5 py-2.5">Tác giả</th>
                      <th className="px-3.5 py-2.5">Tạp chí / Hội nghị</th>
                      <th className="px-3.5 py-2.5">Năm</th>
                      <th className="rounded-tr-xl px-3.5 py-2.5">DOI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE3D7]">
                    {project.publications.map((pub) => (
                      <tr key={pub.id}>
                        <th className="px-3.5 py-3 font-medium text-[#22201C]">
                          {pub.title}
                        </th>
                        <td data-label="Tác giả" className="px-3.5 py-3 text-xs text-[#6A665E]">
                          {pub.authors}
                        </td>
                        <td data-label="Tạp chí" className="px-3.5 py-3 text-xs text-[#6A665E]">
                          {pub.venue}
                        </td>
                        <td data-label="Năm" className="px-3.5 py-3 text-xs tabular-nums">
                          {pub.year}
                        </td>
                        <td data-label="DOI" className="px-3.5 py-3 text-xs font-medium text-[#6B4FD8]">
                          {pub.doi}
                        </td>
                      </tr>
                    ))}
                    {project.publications.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3.5 py-6 text-center text-xs text-[#6A665E]">
                          Chưa có công bố khoa học nào được ghi nhận.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Panel 5: Tài liệu minh chứng */}
        <div
          role="tabpanel"
          id="panel-documents"
          aria-labelledby="tab-documents"
          hidden={activeTab !== "documents"}
          tabIndex={activeTab === "documents" ? 0 : undefined}
        >
          <div className="space-y-4 p-6">
            {project.missingProgressReport ? (
              <div className="flex items-start gap-3 rounded-xl border border-[#F6C89F] bg-[#FDE5CF] p-4 text-sm text-[#9A4E12]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-semibold">
                    Đề tài đang thiếu báo cáo tiến độ định kỳ
                  </div>
                  <p className="mt-0.5 text-xs">
                    {project.missingReportPeriod}. Tải lên tài liệu thuộc nhóm &ldquo;Báo cáo tiến độ&rdquo; để giải tỏa cảnh báo này.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#22201C]">
                Kho tài liệu & minh chứng ({project.documents.length})
              </h2>
              {canUpdateProgress ? (
                <button
                  type="button"
                  onClick={() => setDocModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#22201C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A3730]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Tải lên tài liệu
                </button>
              ) : null}
            </div>

            <div className="divide-y divide-[#EAE3D7] rounded-xl border border-[#EAE3D7]">
              {project.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-[#6B4FD8]" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-medium text-[#22201C]">
                        {doc.name}
                      </div>
                      <div className="text-xs text-[#6A665E]">
                        {doc.category} · Tải bởi {doc.uploadedBy} ngày {doc.uploadedAt}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#6A665E] tabular-nums">
                    {doc.size}
                  </span>
                </div>
              ))}
              {project.documents.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#6A665E]">
                  Chưa có tài liệu nào được tải lên.
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Panel 6: Audit Log (FR-05, FR-10) */}
        <div
          role="tabpanel"
          id="panel-history"
          aria-labelledby="tab-history"
          hidden={activeTab !== "history"}
          tabIndex={activeTab === "history" ? 0 : undefined}
        >
          <div className="space-y-4 p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#22201C]">
              <History className="h-4 w-4 text-[#6A665E]" aria-hidden="true" />
              Nhật ký thao tác & phê duyệt (Audit Log · FR-05)
            </h2>
            <ol className="space-y-3 border-l-2 border-[#EAE3D7] pl-4">
              {project.auditLog.map((entry) => (
                <li key={entry.id} className="rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#22201C]">
                        {entry.action}
                      </span>
                      <RoleBadge role={entry.actorRole} />
                    </div>
                    <span className="text-xs text-[#6A665E] tabular-nums">
                      {entry.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#22201C]">{entry.detail}</p>
                  <div className="mt-1 text-[11px] text-[#6A665E]">
                    Người thực hiện: {entry.actorName}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Modals */}
      <NativeDialog
        open={milestoneModalOpen}
        onClose={() => setMilestoneModalOpen(false)}
        title="Thêm milestone mới"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!msTitle.trim()) return;
            const newMs: Omit<Milestone, "id"> = {
              title: msTitle.trim(),
              description: msDesc.trim() || "Triển khai theo kế hoạch đề tài.",
              dueDate: msDue,
              assignee: msAssignee,
              status: "in_progress",
              progressPercent: 10,
            };
            addMilestone(project.id, newMs);
            setMsTitle("");
            setMsDesc("");
            setMilestoneModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="ms-title" className="block text-sm font-medium text-[#22201C]">
              Tên milestone
            </label>
            <input
              id="ms-title"
              type="text"
              required
              autoFocus
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="ms-desc" className="block text-sm font-medium text-[#22201C]">
              Mô tả yêu cầu đầu ra
            </label>
            <textarea
              id="ms-desc"
              rows={2}
              value={msDesc}
              onChange={(e) => setMsDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ms-due" className="block text-sm font-medium text-[#22201C]">
                Thời hạn
              </label>
              <input
                id="ms-due"
                type="date"
                value={msDue}
                onChange={(e) => setMsDue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ms-assignee" className="block text-sm font-medium text-[#22201C]">
                Người phụ trách
              </label>
              <input
                id="ms-assignee"
                type="text"
                value={msAssignee}
                onChange={(e) => setMsAssignee(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMilestoneModalOpen(false)}
              className="cursor-pointer rounded-xl border border-[#EAE3D7] px-4 py-2 text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#6B4FD8] px-4 py-2 text-sm font-semibold text-white"
            >
              Lưu milestone
            </button>
          </div>
        </form>
      </NativeDialog>

      <NativeDialog
        open={disbModalOpen}
        onClose={() => setDisbModalOpen(false)}
        title="Ghi nhận đợt giải ngân mới"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!disbName.trim()) return;
            addDisbursement(project.id, {
              trancheName: disbName.trim(),
              amount: Math.round(Number(disbAmount || 0) * 1_000_000),
              date: disbDate,
              status: "disbursed",
              documentName: disbDoc.trim() || undefined,
            });
            setDisbName("");
            setDisbModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="disb-name" className="block text-sm font-medium text-[#22201C]">
              Nội dung đợt giải ngân
            </label>
            <input
              id="disb-name"
              type="text"
              required
              autoFocus
              value={disbName}
              onChange={(e) => setDisbName(e.target.value)}
              placeholder="Ví dụ: Đợt 3 – Nghiệm thu thiết bị"
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="disb-amount" className="block text-sm font-medium text-[#22201C]">
                Số tiền (triệu VNĐ)
              </label>
              <input
                id="disb-amount"
                type="text"
                inputMode="numeric"
                value={disbAmount}
                onChange={(e) => setDisbAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="disb-date" className="block text-sm font-medium text-[#22201C]">
                Ngày giải ngân
              </label>
              <input
                id="disb-date"
                type="date"
                value={disbDate}
                onChange={(e) => setDisbDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="disb-doc" className="block text-sm font-medium text-[#22201C]">
              Tên chứng từ đính kèm
            </label>
            <input
              id="disb-doc"
              type="text"
              value={disbDoc}
              onChange={(e) => setDisbDoc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDisbModalOpen(false)}
              className="cursor-pointer rounded-xl border border-[#EAE3D7] px-4 py-2 text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#6B4FD8] px-4 py-2 text-sm font-semibold text-white"
            >
              Xác nhận giải ngân
            </button>
          </div>
        </form>
      </NativeDialog>

      <NativeDialog
        open={pubModalOpen}
        onClose={() => setPubModalOpen(false)}
        title="Ghi nhận công bố khoa học (FR-29, FR-30)"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!pubTitle.trim()) return;
            addPublication(project.id, {
              title: pubTitle.trim(),
              authors: pubAuthors.trim() || project.piName,
              venue: pubVenue.trim() || "Tạp chí Khoa học Công nghệ",
              year: Number(pubYear) || 2026,
              doi: pubDoi.trim(),
            });
            setPubTitle("");
            setPubModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="pub-title" className="block text-sm font-medium text-[#22201C]">
              Tên bài báo
            </label>
            <input
              id="pub-title"
              type="text"
              required
              autoFocus
              value={pubTitle}
              onChange={(e) => setPubTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pub-authors" className="block text-sm font-medium text-[#22201C]">
              Tác giả
            </label>
            <input
              id="pub-authors"
              type="text"
              value={pubAuthors}
              onChange={(e) => setPubAuthors(e.target.value)}
              placeholder="Ví dụ: Tran Q. B., Nguyen M. K."
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="pub-venue" className="block text-sm font-medium text-[#22201C]">
                Tạp chí / Hội nghị
              </label>
              <input
                id="pub-venue"
                type="text"
                value={pubVenue}
                onChange={(e) => setPubVenue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pub-year" className="block text-sm font-medium text-[#22201C]">
                Năm
              </label>
              <input
                id="pub-year"
                type="text"
                inputMode="numeric"
                value={pubYear}
                onChange={(e) => setPubYear(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pub-doi" className="block text-sm font-medium text-[#22201C]">
              DOI
            </label>
            <input
              id="pub-doi"
              type="text"
              value={pubDoi}
              onChange={(e) => setPubDoi(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPubModalOpen(false)}
              className="cursor-pointer rounded-xl border border-[#EAE3D7] px-4 py-2 text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#6B4FD8] px-4 py-2 text-sm font-semibold text-white"
            >
              Lưu công bố
            </button>
          </div>
        </form>
      </NativeDialog>

      <NativeDialog
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title="Tải lên tài liệu / báo cáo tiến độ"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!docName.trim()) return;
            uploadDocument(project.id, {
              name: docName.trim(),
              category: docCategory,
              size: "2.1 MB",
            });
            setDocModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="doc-cat" className="block text-sm font-medium text-[#22201C]">
              Nhóm tài liệu
            </label>
            <select
              id="doc-cat"
              value={docCategory}
              onChange={(e) =>
                setDocCategory(e.target.value as ProjectDocument["category"])
              }
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            >
              <option value="Báo cáo tiến độ">Báo cáo tiến độ</option>
              <option value="Minh chứng">Minh chứng</option>
              <option value="Chứng từ giải ngân">Chứng từ giải ngân</option>
              <option value="Tổng kết">Tổng kết</option>
            </select>
          </div>
          <div>
            <label htmlFor="doc-name" className="block text-sm font-medium text-[#22201C]">
              Tên tệp mô phỏng
            </label>
            <input
              id="doc-name"
              type="text"
              required
              autoFocus
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDocModalOpen(false)}
              className="cursor-pointer rounded-xl border border-[#EAE3D7] px-4 py-2 text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#6B4FD8] px-4 py-2 text-sm font-semibold text-white"
            >
              Tải lên hệ thống
            </button>
          </div>
        </form>
      </NativeDialog>

      <NativeDialog
        open={closureModalOpen}
        onClose={() => setClosureModalOpen(false)}
        title="Gửi báo cáo tổng kết đề tài (FR-32)"
        subtitle="Hồ sơ sẽ được chuyển tới Research Office để đối chiếu deliverables đã cam kết."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitClosure(
              project.id,
              closureSummary.trim() ||
                "Đã hoàn tất các mục tiêu nghiên cứu và đề nghị nghiệm thu đóng đề tài."
            );
            setClosureModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="closure-summary" className="block text-sm font-medium text-[#22201C]">
              Tóm tắt kết quả đạt được
            </label>
            <textarea
              id="closure-summary"
              rows={4}
              required
              autoFocus
              value={closureSummary}
              onChange={(e) => setClosureSummary(e.target.value)}
              placeholder="Nêu tóm tắt kết quả chính, mức độ hoàn thành deliverables và minh chứng đính kèm..."
              className="mt-1 w-full rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setClosureModalOpen(false)}
              className="cursor-pointer rounded-xl border border-[#EAE3D7] px-4 py-2 text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#1D6B43] px-4 py-2 text-sm font-semibold text-white"
            >
              Gửi hồ sơ tổng kết
            </button>
          </div>
        </form>
      </NativeDialog>
    </div>
  );
}

function DisbursementBadge({ status }: { status: DisbursementStatus }) {
  if (status === "disbursed") {
    return (
      <span className="inline-flex rounded-full border border-[#B2E1C7] bg-[#D8F1E3] px-2.5 py-0.5 text-xs font-medium text-[#1D6B43]">
        Đã giải ngân
      </span>
    );
  }
  if (status === "flagged") {
    return (
      <span className="inline-flex rounded-full border border-[#F4C2B9] bg-[#FBE4E0] px-2.5 py-0.5 text-xs font-semibold text-[#A23A27]">
        Cảnh báo chứng từ
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full border border-[#EAE3D7] bg-[#F4EFE6] px-2.5 py-0.5 text-xs font-medium text-[#6A665E]">
      Dự kiến
    </span>
  );
}
