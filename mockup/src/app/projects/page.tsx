"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Globe2,
  Plus,
  Save,
  Search,
  Send,
  Users,
} from "lucide-react";
import { useRexcel } from "@/context/RexcelContext";
import { DOMAINS, FACULTIES, formatVnd, getDisbursedTotal } from "@/mock/data";
import { ProjectStatus } from "@/types/rexcel";
import { ProjectStatusBadge, UserAvatar } from "@/components/ui/StatusBadge";
import { NativeDialog } from "@/components/ui/NativeDialog";

const STATUS_FILTERS: ("all" | ProjectStatus)[] = [
  "all",
  "Draft",
  "Submitted",
  "Under Review",
  "In Progress",
  "Completed",
  "Rejected",
];

function ProjectsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentRole, currentUser, visibleProjects, createProject } =
    useRexcel();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [facultyFilter, setFacultyFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [faculty, setFaculty] = useState(FACULTIES[0]);
  const [domain, setDomain] = useState(DOMAINS[0]);
  const [membersText, setMembersText] = useState("ThS. Nguyễn Minh Khôi");
  const [startDate, setStartDate] = useState("2026-12-15");
  const [endDate, setEndDate] = useState("2027-12-15");
  const [budgetMillions, setBudgetMillions] = useState("450");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setCreateOpen(true);
    }
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleProjects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (facultyFilter !== "all" && p.faculty !== facultyFilter) return false;
      if (q) {
        const hay = `${p.code} ${p.title} ${p.piName} ${p.domain}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleProjects, query, statusFilter, facultyFilter]);

  const canCreate = currentRole === "pi" || currentRole === "admin";

  const handleCreate = (submitNow: boolean) => {
    if (title.trim().length < 8) {
      setFormError("Tên đề tài cần tối thiểu 8 ký tự.");
      return;
    }
    if (description.trim().length < 15) {
      setFormError("Vui lòng nhập mô tả mục tiêu đề tài (tối thiểu 15 ký tự).");
      return;
    }
    const millions = Number(budgetMillions);
    if (!Number.isFinite(millions) || millions <= 0) {
      setFormError("Ngân sách dự kiến phải lớn hơn 0 triệu VNĐ.");
      return;
    }

    setFormError(null);
    const created = createProject(
      {
        title,
        description,
        faculty,
        domain,
        members: membersText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        startDate,
        endDate,
        budgetApproved: Math.round(millions * 1_000_000),
      },
      submitNow
    );

    setCreateOpen(false);
    setTitle("");
    setDescription("");
    router.push(`/projects/${created.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B1916] sm:text-3xl">
            Danh sách đề tài nghiên cứu
          </h1>
          <p className="mt-1 text-sm text-[#68635A]">
            Quản lý hồ sơ đề tài, tiến độ thực hiện grant và trạng thái tuyển thành viên / công khai kết nối.
          </p>
        </div>

        {canCreate ? (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1B1916] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#332F29]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo đề tài mới
          </button>
        ) : null}
      </div>

      {/* Search & Filters */}
      <search className="rexcel-card space-y-3 p-4">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          <div className="md:col-span-2">
            <label
              htmlFor="project-search"
              className="block text-xs font-semibold text-[#68635A]"
            >
              Tìm kiếm theo mã, tên đề tài, chủ nhiệm (PI) hoặc lĩnh vực
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68635A]"
                aria-hidden="true"
              />
              <input
                id="project-search"
                name="q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ví dụ: REX-2026-01, tim mạch, Trần Quốc Bảo..."
                className="w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] py-2 pl-9 pr-3 text-sm text-[#1B1916]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="project-faculty"
              className="block text-xs font-semibold text-[#68635A]"
            >
              Khoa / Viện
            </label>
            <select
              id="project-faculty"
              name="faculty"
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
        </form>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#1B1916] bg-[#1B1916] text-white"
                    : "border-[#E7DFD2] bg-[#F7F4EE] text-[#68635A] hover:text-[#1B1916]"
                }`}
              >
                {st === "all" ? "Tất cả" : st}
              </button>
            );
          })}
        </div>
      </search>

      {/* Projects Table */}
      <section className="rexcel-card p-5">
        <div className="flex items-center justify-between">
          <h2
            id="projects-list-heading"
            className="font-display text-base font-bold text-[#1B1916]"
          >
            Kết quả ({filtered.length} đề tài)
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#E7DFD2] bg-[#F7F4EE] p-8 text-center text-sm text-[#68635A]">
            Không tìm thấy đề tài phù hợp với từ khóa hoặc bộ lọc hiện tại.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="projects-list-heading"
            className="table-wrapper mt-4"
          >
            <table className="rexcel-table text-left text-sm">
              <thead>
                <tr className="text-xs font-semibold text-[#68635A]">
                  <th className="rounded-tl-xl px-3.5 py-2.5">Mã</th>
                  <th className="px-3.5 py-2.5">Đề tài & Kết nối</th>
                  <th className="px-3.5 py-2.5">Chủ nhiệm (PI)</th>
                  <th className="px-3.5 py-2.5">Giải ngân</th>
                  <th className="px-3.5 py-2.5">Trạng thái</th>
                  <th className="rounded-tr-xl px-3.5 py-2.5 text-right">
                    Chi tiết
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DFD2]">
                {filtered.map((p) => {
                  const disbursed = getDisbursedTotal(p);
                  const hasAlert =
                    p.milestones.some((m) => m.status === "overdue") ||
                    p.missingProgressReport ||
                    Boolean(p.budgetAnomalyNote);
                  return (
                    <tr key={p.id} className="hover:bg-[#F7F4EE]">
                      <th className="whitespace-nowrap px-3.5 py-3.5 font-bold text-[#1B1916]">
                        {p.code}
                      </th>
                      <td data-label="Đề tài" className="px-3.5 py-3.5">
                        <Link
                          href={`/projects/${p.id}`}
                          className="font-bold text-[#1B1916] hover:text-[#6B4FD8]"
                        >
                          {p.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#68635A]">
                          <span>{p.faculty}</span>
                          <span>·</span>
                          <span>{p.domain}</span>
                          {p.recruitingMembers ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2 py-0.5 text-[11px] font-semibold text-[#C9821F]">
                              <Users className="h-3 w-3" aria-hidden="true" />
                              Đang tuyển thành viên
                            </span>
                          ) : null}
                          {p.openForInternationalCollab ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F1EDFD] px-2 py-0.5 text-[11px] font-semibold text-[#6B4FD8]">
                              <Globe2 className="h-3 w-3" aria-hidden="true" />
                              Công khai kết nối quốc tế
                            </span>
                          ) : null}
                          {hasAlert ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#A23A27]">
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              Có cảnh báo
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td data-label="Chủ nhiệm" className="whitespace-nowrap px-3.5 py-3.5 text-xs text-[#1B1916]">
                        <div className="flex items-center gap-2">
                          <UserAvatar name={p.piName} role="pi" size="sm" />
                          <span className="font-medium">{p.piName}</span>
                        </div>
                      </td>
                      <td data-label="Giải ngân" className="whitespace-nowrap px-3.5 py-3.5 text-xs tabular-nums">
                        <div className="font-bold text-[#1B1916]">
                          {formatVnd(disbursed)}
                        </div>
                        <div className="text-[#68635A]">
                          / {formatVnd(p.budgetApproved)}
                        </div>
                      </td>
                      <td data-label="Trạng thái" className="whitespace-nowrap px-3.5 py-3.5">
                        <ProjectStatusBadge status={p.status} />
                      </td>
                      <td data-label="Chi tiết" className="whitespace-nowrap px-3.5 py-3.5 text-right">
                        <Link
                          href={`/projects/${p.id}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#E7DFD2] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B1916] transition-colors hover:border-[#6B4FD8] hover:text-[#6B4FD8]"
                        >
                          Mở chi tiết
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <NativeDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo đề tài nghiên cứu mới"
        subtitle={`Chủ nhiệm đề tài (PI): ${currentUser.name} · Có thể lưu nháp hoặc gửi xét duyệt ngay.`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCreate(true);
          }}
          className="space-y-4"
        >
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-[#F4C2B9] bg-[#FBE4E0] px-3.5 py-2.5 text-xs font-medium text-[#A23A27]"
            >
              {formError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="new-title"
              className="block text-sm font-semibold text-[#1B1916]"
            >
              Tên đề tài nghiên cứu <span className="text-[#A23A27]">*</span>
            </label>
            <input
              id="new-title"
              name="title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập tên đề tài rõ ràng, súc tích..."
              className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3.5 py-2 text-sm text-[#1B1916]"
            />
          </div>

          <div>
            <label
              htmlFor="new-desc"
              className="block text-sm font-semibold text-[#1B1916]"
            >
              Mô tả mục tiêu & phạm vi <span className="text-[#A23A27]">*</span>
            </label>
            <textarea
              id="new-desc"
              name="description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tóm tắt bài toán nghiên cứu, phương pháp và kết quả dự kiến..."
              className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3.5 py-2 text-sm text-[#1B1916]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-faculty"
                className="block text-sm font-semibold text-[#1B1916]"
              >
                Khoa / Viện chủ trì
              </label>
              <select
                id="new-faculty"
                name="faculty"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              >
                {FACULTIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-domain"
                className="block text-sm font-semibold text-[#1B1916]"
              >
                Lĩnh vực nghiên cứu
              </label>
              <select
                id="new-domain"
                name="domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              >
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-members"
              className="block text-sm font-semibold text-[#1B1916]"
            >
              Thành viên tham gia (ngăn cách bằng dấu phẩy)
            </label>
            <input
              id="new-members"
              name="members"
              type="text"
              value={membersText}
              onChange={(e) => setMembersText(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3.5 py-2 text-sm text-[#1B1916]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="new-start"
                className="block text-sm font-semibold text-[#1B1916]"
              >
                Ngày bắt đầu
              </label>
              <input
                id="new-start"
                name="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              />
            </div>

            <div>
              <label
                htmlFor="new-end"
                className="block text-sm font-semibold text-[#1B1916]"
              >
                Ngày kết thúc
              </label>
              <input
                id="new-end"
                name="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              />
            </div>

            <div>
              <label
                htmlFor="new-budget"
                className="block text-sm font-semibold text-[#1B1916]"
              >
                Ngân sách (triệu VNĐ)
              </label>
              <input
                id="new-budget"
                name="budget"
                type="text"
                inputMode="numeric"
                value={budgetMillions}
                onChange={(e) => setBudgetMillions(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E7DFD2] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="cursor-pointer rounded-xl border border-[#E7DFD2] bg-white px-4 py-2 text-sm font-medium text-[#68635A] hover:bg-[#F7F4EE]"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => handleCreate(false)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E7DFD2] bg-[#F2ECE2] px-4 py-2 text-sm font-semibold text-[#1B1916] hover:bg-[#E7DFD2]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Lưu bản nháp
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#6B4FD8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5B3FC8]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Gửi xét duyệt
            </button>
          </div>
        </form>
      </NativeDialog>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="rexcel-card p-8 text-sm text-[#68635A]">
          Đang tải danh sách đề tài...
        </div>
      }
    >
      <ProjectsContent />
    </Suspense>
  );
}
