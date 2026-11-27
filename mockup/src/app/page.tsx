"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  FilterX,
  FolderKanban,
  Lock,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  canAccessDashboard,
  getDefaultRouteForRole,
  useRexcel,
} from "@/context/RexcelContext";
import {
  DOMAINS,
  FACULTIES,
  formatVnd,
  getDisbursedTotal,
  ROLE_META,
} from "@/mock/data";
import { ProjectStatus } from "@/types/rexcel";
import { ProjectStatusBadge, UserAvatar } from "@/components/ui/StatusBadge";

const ALL_STATUSES: ProjectStatus[] = [
  "Draft",
  "Submitted",
  "Under Review",
  "In Progress",
  "Completed",
  "Rejected",
];

export default function PortfolioDashboardPage() {
  const router = useRouter();
  const { currentRole, visibleProjects, switchRole } = useRexcel();

  const [yearFilter, setYearFilter] = useState<string>("all");
  const [facultyFilter, setFacultyFilter] = useState<string>("all");
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredProjects = useMemo(() => {
    return visibleProjects.filter((p) => {
      if (yearFilter !== "all" && String(p.year) !== yearFilter) return false;
      if (facultyFilter !== "all" && p.faculty !== facultyFilter) return false;
      if (domainFilter !== "all" && p.domain !== domainFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      return true;
    });
  }, [visibleProjects, yearFilter, facultyFilter, domainFilter, statusFilter]);

  const metrics = useMemo(() => {
    const total = filteredProjects.length;
    const inProgress = filteredProjects.filter(
      (p) => p.status === "In Progress"
    ).length;
    const pendingReview = filteredProjects.filter(
      (p) =>
        p.status === "Submitted" ||
        p.status === "Under Review" ||
        p.closureSubmission?.status === "pending_review"
    ).length;
    const completed = filteredProjects.filter(
      (p) => p.status === "Completed" || p.status === "Closed"
    ).length;
    const rejected = filteredProjects.filter(
      (p) => p.status === "Rejected"
    ).length;
    const totalBudget = filteredProjects.reduce(
      (s, p) => s + p.budgetApproved,
      0
    );
    const totalDisbursed = filteredProjects.reduce(
      (s, p) => s + getDisbursedTotal(p),
      0
    );
    const disbursedPct =
      totalBudget > 0 ? Math.round((totalDisbursed / totalBudget) * 100) : 0;

    return {
      total,
      inProgress,
      pendingReview,
      completed,
      rejected,
      totalBudget,
      totalDisbursed,
      disbursedPct,
    };
  }, [filteredProjects]);

  const facultyChartData = useMemo(() => {
    return FACULTIES.map((fac) => {
      const list = filteredProjects.filter((p) => p.faculty === fac);
      const shortName = fac.replace("Viện ", "");
      return {
        name: shortName,
        "Đang thực hiện": list.filter((p) => p.status === "In Progress").length,
        "Chờ duyệt / Nháp": list.filter(
          (p) =>
            p.status === "Submitted" ||
            p.status === "Under Review" ||
            p.status === "Draft"
        ).length,
        "Hoàn thành": list.filter(
          (p) => p.status === "Completed" || p.status === "Closed"
        ).length,
      };
    });
  }, [filteredProjects]);

  const budgetChartData = useMemo(() => {
    return filteredProjects.slice(0, 6).map((p) => ({
      code: p.code.replace("REX-", ""),
      "Được duyệt (tr)": Math.round(p.budgetApproved / 1_000_000),
      "Đã giải ngân (tr)": Math.round(getDisbursedTotal(p) / 1_000_000),
    }));
  }, [filteredProjects]);

  const alertRows = useMemo(() => {
    const rows: {
      projectId: string;
      code: string;
      title: string;
      piName: string;
      issueType: string;
      detail: string;
      severity: "high" | "medium";
      targetTab: string;
    }[] = [];

    for (const p of filteredProjects) {
      const overdueMs = p.milestones.filter((m) => m.status === "overdue");
      for (const m of overdueMs) {
        rows.push({
          projectId: p.id,
          code: p.code,
          title: p.title,
          piName: p.piName,
          issueType: "Milestone quá hạn",
          detail: `${m.title} (chậm ${m.daysOverdue ?? 0} ngày · Hạn ${m.dueDate})`,
          severity: (m.daysOverdue ?? 0) >= 30 ? "high" : "medium",
          targetTab: "milestones",
        });
      }
      if (p.missingProgressReport) {
        rows.push({
          projectId: p.id,
          code: p.code,
          title: p.title,
          piName: p.piName,
          issueType: "Thiếu báo cáo",
          detail: p.missingReportPeriod ?? "Chưa nộp báo cáo tiến độ định kỳ",
          severity: "medium",
          targetTab: "documents",
        });
      }
      if (
        p.budgetAnomalyNote ||
        p.disbursements.some((d) => d.status === "flagged")
      ) {
        rows.push({
          projectId: p.id,
          code: p.code,
          title: p.title,
          piName: p.piName,
          issueType: "Bất thường giải ngân",
          detail:
            p.budgetAnomalyNote ??
            p.disbursements.find((d) => d.status === "flagged")?.warningNote ??
            "Thiếu chứng từ giải ngân",
          severity: "high",
          targetTab: "budget",
        });
      }
      const riskDeliverable = p.deliverables.find(
        (d) => d.isKey && d.status === "at_risk"
      );
      if (riskDeliverable) {
        rows.push({
          projectId: p.id,
          code: p.code,
          title: p.title,
          piName: p.piName,
          issueType: "Deliverable có nguy cơ",
          detail: `${riskDeliverable.title} (Hạn ${riskDeliverable.dueDate})`,
          severity: "medium",
          targetTab: "outputs",
        });
      }
    }
    return rows;
  }, [filteredProjects]);

  if (!canAccessDashboard(currentRole)) {
    return (
      <div className="rexcel-card mx-auto max-w-2xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDE5CF] text-[#9A4E12]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="font-display mt-4 text-xl font-bold text-[#1B1916]">
          Portfolio Dashboard chỉ dành cho Research Office & Lãnh đạo trường
        </h1>
        <p className="mt-2 text-sm text-[#68635A]">
          Theo phân quyền (FR-03, FR-37, FR-42), vai trò{" "}
          <strong className="text-[#1B1916]">
            {ROLE_META[currentRole].shortLabel}
          </strong>{" "}
          làm việc tại không gian riêng để quản lý đề tài và kết nối nhóm nghiên cứu.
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

  const hasFilters =
    yearFilter !== "all" ||
    facultyFilter !== "all" ||
    domainFilter !== "all" ||
    statusFilter !== "all";

  const resetFilters = () => {
    setYearFilter("all");
    setFacultyFilter("all");
    setDomainFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="space-y-6">
      {/* Executive Header + AI Launch Strip */}
      <section className="rexcel-card overflow-hidden">
        <div className="grid grid-cols-1 gap-6 bg-[#1B1916] p-6 text-white lg:grid-cols-12 lg:items-center lg:p-7">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#C8BAFA]">
              {ROLE_META[currentRole].label} · Toàn cảnh danh mục nghiên cứu
            </div>
            <h1 className="font-display mt-3 text-2xl font-bold leading-tight sm:text-3xl">
              Portfolio Dashboard
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-white/75">
              Giám sát đồng thời {visibleProjects.length} đề tài toàn trường, tiến độ giải ngân và phát hiện sớm các mốc quá hạn (FR-37 → FR-42).
            </p>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/15 bg-white/8 p-4 lg:col-span-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6B4FD8] text-white">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#C8BAFA]">
                  Research Portfolio Intelligence Agent
                </div>
                <p className="mt-0.5 text-xs text-white/80">
                  Hiện có <strong className="text-white">{alertRows.length} cảnh báo</strong> cần rà soát. Hỏi AI để tổng hợp rủi ro và tạo báo cáo nháp.
                </p>
              </div>
            </div>
            <Link
              href="/ai-assistant"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B4FD8] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#5B3FC8]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Mở AI Assistant phân tích ngay
            </Link>
          </div>
        </div>

        {/* Filter Bar */}
        <search className="border-t border-[#E7DFD2] bg-white p-4">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label
                htmlFor="filter-year"
                className="block text-xs font-semibold text-[#68635A]"
              >
                Năm triển khai
              </label>
              <select
                id="filter-year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              >
                <option value="all">Tất cả các năm</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-faculty"
                className="block text-xs font-semibold text-[#68635A]"
              >
                Khoa / Viện
              </label>
              <select
                id="filter-faculty"
                value={facultyFilter}
                onChange={(e) => setFacultyFilter(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              >
                <option value="all">Tất cả Khoa / Viện</option>
                {FACULTIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-domain"
                className="block text-xs font-semibold text-[#68635A]"
              >
                Lĩnh vực nghiên cứu
              </label>
              <select
                id="filter-domain"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              >
                <option value="all">Tất cả lĩnh vực</option>
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-status"
                className="block text-xs font-semibold text-[#68635A]"
              >
                Trạng thái đề tài
              </label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              >
                <option value="all">Tất cả trạng thái</option>
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasFilters}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm font-semibold text-[#68635A] transition-colors hover:bg-[#EFE7DA] hover:text-[#1B1916] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FilterX className="h-4 w-4" aria-hidden="true" />
                Đặt lại bộ lọc
              </button>
            </div>
          </form>
        </search>
      </section>

      {/* KPI Bento */}
      <section
        aria-label="Chỉ số tổng quan"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rexcel-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#68635A]">
              Tổng đề tài
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F1EDFD] text-[#6B4FD8]">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[#1B1916] tabular-nums">
              {metrics.total}
            </span>
            <span className="text-xs text-[#68635A]">
              ({metrics.rejected} từ chối)
            </span>
          </div>
          <div className="mt-2 text-xs text-[#68635A]">
            Trong phạm vi bộ lọc hiện tại
          </div>
        </div>

        <div className="rexcel-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#68635A]">
              Đang thực hiện
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF2FD] text-[#2D6FCB]">
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[#1B1916] tabular-nums">
              {metrics.inProgress}
            </span>
            <span className="rounded-full bg-[#F1EDFD] px-2 py-0.5 text-xs font-semibold text-[#6B4FD8]">
              In Progress
            </span>
          </div>
          <div className="mt-2 text-xs text-[#9A4E12] font-medium">
            {alertRows.length} cảnh báo cần theo dõi
          </div>
        </div>

        <div className="rexcel-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#68635A]">
              Chờ xét duyệt / Nghiệm thu
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D8F1E3] text-[#1D6B43]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[#1B1916] tabular-nums">
              {metrics.pendingReview}
            </span>
            <span className="text-xs font-semibold text-[#1D6B43]">
              · {metrics.completed} hoàn thành
            </span>
          </div>
          <div className="mt-2 text-xs text-[#68635A]">
            Đề xuất mới & hồ sơ tổng kết
          </div>
        </div>

        <div className="rexcel-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#68635A]">
              Ngân sách & Giải ngân
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDE5CF] text-[#9A4E12]">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-[#1B1916] tabular-nums">
              {formatVnd(metrics.totalBudget)}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F2ECE2]">
              <div
                className="h-full rounded-full bg-[#1D6B43]"
                style={{ width: `${Math.min(100, metrics.disbursedPct)}%` }}
              />
            </div>
            <span className="text-xs font-bold text-[#1D6B43] tabular-nums">
              {metrics.disbursedPct}%
            </span>
          </div>
        </div>
      </section>

      {/* Analytics Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rexcel-card p-5">
          <h2 className="font-display text-base font-bold text-[#1B1916]">
            Phân bố đề tài theo Khoa / Viện
          </h2>
          <p className="text-xs text-[#68635A]">
            Tỷ trọng theo nhóm trạng thái thực hiện trên toàn trường
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={facultyChartData}
                margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD2" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#68635A" }}
                  axisLine={{ stroke: "#E7DFD2" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#68635A" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E7DFD2",
                    backgroundColor: "#FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Đang thực hiện" stackId="a" fill="#6B4FD8" />
                <Bar dataKey="Chờ duyệt / Nháp" stackId="a" fill="#C9821F" />
                <Bar
                  dataKey="Hoàn thành"
                  stackId="a"
                  fill="#1D6B43"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rexcel-card p-5">
          <h2 className="font-display text-base font-bold text-[#1B1916]">
            Ngân sách được duyệt vs. Đã giải ngân
          </h2>
          <p className="text-xs text-[#68635A]">
            Đơn vị: Triệu VNĐ (6 đề tài gần nhất trong bộ lọc)
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={budgetChartData}
                margin={{ top: 8, right: 12, left: -8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD2" vertical={false} />
                <XAxis
                  dataKey="code"
                  tick={{ fontSize: 11, fill: "#68635A" }}
                  axisLine={{ stroke: "#E7DFD2" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#68635A" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E7DFD2",
                    backgroundColor: "#FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="Được duyệt (tr)"
                  fill="#E7DFD2"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Đã giải ngân (tr)"
                  fill="#2D6FCB"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Priority Alert Cards (FR-40 & FR-18) */}
      <section className="rexcel-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#1B1916]">
              <AlertTriangle className="h-4 w-4 text-[#9A4E12]" aria-hidden="true" />
              Cảnh báo cần xử lý ngay ({alertRows.length})
            </h2>
            <p className="text-xs text-[#68635A]">
              Milestone quá hạn, thiếu báo cáo định kỳ, deliverable rủi ro và bất thường chứng từ giải ngân.
            </p>
          </div>
          <Link
            href="/approvals"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#6B4FD8] hover:underline"
          >
            Đi tới Hàng chờ xét duyệt
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {alertRows.map((row, idx) => (
            <div
              key={`${row.projectId}-${idx}`}
              className={`flex flex-col justify-between gap-3 rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-4 border-l-4 ${
                row.severity === "high"
                  ? "border-l-[#A23A27]"
                  : "border-l-[#C9821F]"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded bg-white px-2 py-0.5 text-xs font-bold text-[#1B1916]">
                    {row.code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      row.severity === "high"
                        ? "bg-[#FBE4E0] text-[#A23A27]"
                        : "bg-[#FDE5CF] text-[#9A4E12]"
                    }`}
                  >
                    {row.issueType}
                  </span>
                </div>
                <div className="mt-2 text-sm font-bold text-[#1B1916]">
                  {row.title}
                </div>
                <p className="mt-1 text-xs text-[#68635A]">{row.detail}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[#E7DFD2] pt-2.5 text-xs">
                <span className="text-[#68635A]">PI: {row.piName}</span>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/projects/${row.projectId}?tab=${row.targetTab}`)
                  }
                  className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#6B4FD8] hover:underline"
                >
                  Kiểm tra hồ sơ
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Portfolio Table */}
      <section className="rexcel-card p-5">
        <div className="flex items-center justify-between">
          <h2
            id="snapshot-table-heading"
            className="font-display text-base font-bold text-[#1B1916]"
          >
            Danh mục đề tài ({filteredProjects.length})
          </h2>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#6B4FD8] hover:underline"
          >
            Xem toàn bộ
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="snapshot-table-heading"
          className="table-wrapper mt-4"
        >
          <table className="rexcel-table text-left text-sm">
            <thead>
              <tr className="text-xs font-semibold text-[#68635A]">
                <th className="rounded-tl-xl px-3.5 py-2.5">Mã</th>
                <th className="px-3.5 py-2.5">Đề tài & Chủ nhiệm</th>
                <th className="px-3.5 py-2.5">Khoa / Viện</th>
                <th className="px-3.5 py-2.5">Ngân sách</th>
                <th className="rounded-tr-xl px-3.5 py-2.5">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7DFD2]">
              {filteredProjects.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F4EE]">
                  <th className="whitespace-nowrap px-3.5 py-3 font-bold text-[#1B1916]">
                    <Link
                      href={`/projects/${p.id}`}
                      className="text-[#6B4FD8] hover:underline"
                    >
                      {p.code}
                    </Link>
                  </th>
                  <td data-label="Đề tài" className="px-3.5 py-3">
                    <Link
                      href={`/projects/${p.id}`}
                      className="font-semibold text-[#1B1916] hover:text-[#6B4FD8]"
                    >
                      {p.title}
                    </Link>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[#68635A]">
                      <UserAvatar name={p.piName} role="pi" size="sm" />
                      <span>{p.piName}</span>
                    </div>
                  </td>
                  <td data-label="Khoa / Viện" className="px-3.5 py-3 text-xs text-[#68635A]">
                    {p.faculty}
                  </td>
                  <td data-label="Ngân sách" className="whitespace-nowrap px-3.5 py-3 text-xs font-semibold text-[#1B1916] tabular-nums">
                    {formatVnd(p.budgetApproved)}
                  </td>
                  <td data-label="Trạng thái" className="whitespace-nowrap px-3.5 py-3">
                    <ProjectStatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
