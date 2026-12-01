"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FolderKanban,
  Globe2,
  Mail,
  Plus,
  Send,
  UserPlus,
  Users,
} from "lucide-react";
import { useRexcel } from "@/context/RexcelContext";
import { AVAILABILITY_META } from "@/mock/data";
import { AvailabilityStatus } from "@/types/rexcel";
import {
  AvailabilityBadge,
  MilestoneStatusBadge,
  ProjectStatusBadge,
  UserAvatar,
} from "@/components/ui/StatusBadge";

const AVAILABILITY_OPTIONS: AvailabilityStatus[] = [
  "seeking_team",
  "recruiting",
  "open_global_collab",
  "busy",
];

export default function PersonalWorkspacePage() {
  const {
    currentRole,
    currentUser,
    projects,
    visibleProjects,
    users,
    collaborationRequests,
    updateMyAvailability,
    toggleProjectRecruiting,
  } = useRexcel();

  const [noteDraft, setNoteDraft] = useState(
    currentUser.availabilityNote ?? ""
  );

  const isPi = currentRole === "pi";
  const isMember = currentRole === "member";

  const seekingCandidates = useMemo(
    () =>
      users
        .filter(
          (u) =>
            u.id !== currentUser.id &&
            (u.availabilityStatus === "seeking_team" ||
              u.availabilityStatus === "open_global_collab")
        )
        .slice(0, 3),
    [users, currentUser.id]
  );

  const recruitingProjects = useMemo(
    () => projects.filter((p) => p.recruitingMembers).slice(0, 3),
    [projects]
  );

  const assignedMilestones = useMemo(() => {
    const list: {
      projectId: string;
      projectCode: string;
      projectTitle: string;
      milestone: (typeof projects)[number]["milestones"][number];
    }[] = [];
    for (const p of visibleProjects) {
      for (const m of p.milestones) {
        if (m.assignee === currentUser.name || isMember) {
          list.push({
            projectId: p.id,
            projectCode: p.code,
            projectTitle: p.title,
            milestone: m,
          });
        }
      }
    }
    return list.slice(0, 4);
  }, [visibleProjects, currentUser.name, isMember]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#68635A]">
            Không gian nghiên cứu cá nhân ·{" "}
            {isPi ? "Chủ nhiệm đề tài (PI)" : "Thành viên / Nghiên cứu viên"}
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-[#1B1916] sm:text-3xl">
            Xin chào, {currentUser.name}
          </h1>
          <p className="mt-1 text-sm text-[#68635A]">
            Cập nhật trạng thái tìm nhóm, tuyển thành viên và thông tin hiển thị công khai để đối tác &amp; giáo sư quốc tế xem và kết nối.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/collaboration"
            className="inline-flex items-center gap-2 rounded-xl bg-[#6B4FD8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5B3FC8]"
          >
            <Globe2 className="h-4 w-4" aria-hidden="true" />
            Hồ sơ công khai &amp; Matching
          </Link>
          {isPi ? (
            <Link
              href="/projects?new=1"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B1916] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#332F29]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tạo đề tài mới
            </Link>
          ) : null}
        </div>
      </div>

      {/* Availability & Matching Status Hero Card */}
      <section className="rexcel-card overflow-hidden">
        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <div className="flex items-start gap-3.5">
                <UserAvatar name={currentUser.name} role={currentRole} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#1B1916]">
                      {currentUser.name}
                    </h2>
                    <AvailabilityBadge status={currentUser.availabilityStatus} />
                  </div>
                  <p className="mt-0.5 text-xs text-[#68635A]">
                    {currentUser.title} · {currentUser.faculty}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#1B1916]">
                {currentUser.bio}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {currentUser.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-[#E7DFD2] bg-[#F7F4EE] px-2.5 py-1 text-xs font-medium text-[#1B1916]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-4 border-t border-[#E7DFD2] pt-4 text-xs text-[#68635A] tabular-nums">
              <span>
                Đề tài tham gia:{" "}
                <strong className="text-[#1B1916]">{visibleProjects.length}</strong>
              </span>
              <span>
                Công bố:{" "}
                <strong className="text-[#1B1916]">
                  {currentUser.publicationsCount ?? 0}
                </strong>
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7DFD2] bg-[#F7F4EE] p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#1B1916]">
                  Trạng thái kết nối & Tìm nhóm (Matching)
                </h3>
                <p className="mt-0.5 text-xs text-[#68635A]">
                  Chọn trạng thái hiển thị công khai trên bảng Matching toàn trường.
                </p>
              </div>
              <Compass className="h-4 w-4 text-[#6B4FD8]" aria-hidden="true" />
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {AVAILABILITY_OPTIONS.map((statusKey) => {
                const meta = AVAILABILITY_META[statusKey];
                const selected = currentUser.availabilityStatus === statusKey;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => updateMyAvailability(statusKey, noteDraft)}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? "border-[#1B1916] bg-white shadow-xs ring-1 ring-[#1B1916]"
                        : "border-[#E7DFD2] bg-white/70 hover:bg-white"
                    }`}
                  >
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                        selected && meta.pulse ? "status-pulse" : ""
                      }`}
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#1B1916]">
                          {meta.shortLabel}
                        </span>
                        {selected ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-[#1D6B43]"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#68635A]">
                        {meta.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMyAvailability(currentUser.availabilityStatus, noteDraft);
              }}
              className="mt-3.5 flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="avail-note" className="sr-only">
                Lời nhắn tìm nhóm hoặc tiêu chí hợp tác
              </label>
              <input
                id="avail-note"
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Mô tả ngắn nhu cầu tìm nhóm hoặc hướng hợp tác..."
                className="w-full rounded-xl border border-[#E7DFD2] bg-white px-3.5 py-2 text-xs text-[#1B1916]"
              />
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded-xl bg-[#1B1916] px-4 py-2 text-xs font-semibold text-white hover:bg-[#332F29]"
              >
                Cập nhật ghi chú
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace Bento */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-7">
          {isPi ? (
            <section className="rexcel-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#1B1916]">
                    Đề tài của tôi ({visibleProjects.length})
                  </h2>
                  <p className="text-xs text-[#68635A]">
                    Bật chế độ tuyển thành viên để sinh viên/nghiên cứu viên ứng tuyển.
                  </p>
                </div>
                <Link
                  href="/projects"
                  className="text-xs font-semibold text-[#6B4FD8] hover:underline"
                >
                  Xem tất cả
                </Link>
              </div>

              <div className="mt-4 space-y-3">
                {visibleProjects.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#1B1916]">
                          {p.code}
                        </span>
                        <ProjectStatusBadge status={p.status} />
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleProjectRecruiting(p.id)}
                        className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          p.recruitingMembers
                            ? "border-[#F3D39E] bg-[#FDF3E3] text-[#C9821F]"
                            : "border-[#E7DFD2] bg-white text-[#68635A]"
                        }`}
                      >
                        {p.recruitingMembers
                          ? "● Đang mở tuyển thành viên"
                          : "Bật tuyển thành viên"}
                      </button>
                    </div>

                    <Link
                      href={`/projects/${p.id}`}
                      className="mt-2 block text-sm font-bold text-[#1B1916] hover:text-[#6B4FD8]"
                    >
                      {p.title}
                    </Link>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#68635A]">
                      <span>
                        Thành viên: {p.members.length} · Milestones: {p.milestones.length}
                      </span>
                      <Link
                        href={`/projects/${p.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#6B4FD8] hover:underline"
                      >
                        Quản lý chi tiết
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <section className="rexcel-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#1B1916]">
                    Nhiệm vụ & Milestones được giao
                  </h2>
                  <p className="text-xs text-[#68635A]">
                    Theo dõi tiến độ các đầu việc thuộc đề tài bạn đang tham gia.
                  </p>
                </div>
                <Link
                  href="/projects"
                  className="text-xs font-semibold text-[#6B4FD8] hover:underline"
                >
                  Đề tài của tôi
                </Link>
              </div>

              <div className="mt-4 space-y-3">
                {assignedMilestones.map((item) => (
                  <Link
                    key={item.milestone.id}
                    href={`/projects/${item.projectId}?tab=milestones`}
                    className="rexcel-card-hover block rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#6B4FD8]">
                        {item.projectCode}
                      </span>
                      <MilestoneStatusBadge
                        status={item.milestone.status}
                        daysOverdue={item.milestone.daysOverdue}
                      />
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-[#1B1916]">
                      {item.milestone.title}
                    </div>
                    <div className="mt-1 text-xs text-[#68635A]">
                      {item.projectTitle} · Hạn {item.milestone.dueDate} · Tiến độ{" "}
                      <strong className="text-[#1B1916]">
                        {item.milestone.progressPercent}%
                      </strong>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Talent / Project Matching Preview */}
          <section className="rexcel-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#1B1916]">
                  <Users className="h-4 w-4 text-[#1D6B43]" aria-hidden="true" />
                  {isPi
                    ? "Thành viên đang tìm nhóm phù hợp"
                    : "Đề tài đang tuyển thành viên phù hợp"}
                </h2>
                <p className="text-xs text-[#68635A]">
                  {isPi
                    ? "Các nghiên cứu viên đang bật trạng thái tìm nhóm cùng lĩnh vực."
                    : "Gợi ý đề tài cần kỹ năng khớp với hồ sơ của bạn."}
                </p>
              </div>
              <Link
                href={isPi ? "/collaboration?tab=talent" : "/collaboration"}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4FD8] hover:underline"
              >
                Xem tất cả
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {isPi
                ? seekingCandidates.map((cand) => (
                    <div
                      key={cand.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <UserAvatar name={cand.name} role={cand.role} size="md" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#1B1916]">
                              {cand.name}
                            </span>
                            <AvailabilityBadge status={cand.availabilityStatus} />
                          </div>
                          <div className="mt-0.5 text-xs text-[#68635A]">
                            {cand.faculty} · {cand.skills.slice(0, 3).join(" · ")}
                          </div>
                        </div>
                      </div>
                      <Link
                        href="/collaboration?tab=talent"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#1B1916] ring-1 ring-[#E7DFD2] hover:ring-[#6B4FD8]"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-[#6B4FD8]" aria-hidden="true" />
                        Mời vào nhóm
                      </Link>
                    </div>
                  ))
                : recruitingProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-white px-2 py-0.5 text-xs font-bold text-[#6B4FD8]">
                            {proj.code}
                          </span>
                          <span className="rounded-full bg-[#D8F1E3] px-2 py-0.5 text-[11px] font-bold text-[#1D6B43]">
                            Khớp 92% kỹ năng
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-bold text-[#1B1916]">
                          {proj.title}
                        </div>
                        <div className="mt-0.5 text-xs text-[#68635A]">
                          PI: {proj.piName} · Vị trí:{" "}
                          {proj.openPositions?.[0]?.role ?? "Cộng tác viên nghiên cứu"}
                        </div>
                      </div>
                      <Link
                        href="/collaboration"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1B1916] px-3 py-2 text-xs font-semibold text-white hover:bg-[#332F29]"
                      >
                        Ứng tuyển
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  ))}
            </div>
          </section>
        </div>

        {/* Right Column: Public Profile Showcase Preview & Collaboration Feed */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rexcel-card overflow-hidden">
            <div className="bg-[#1B1916] px-5 py-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C8BAFA]">
                  <Globe2 className="h-4 w-4" aria-hidden="true" />
                  CỔNG THÔNG TIN CÔNG KHAI · PUBLIC PROFILE
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    currentUser.availabilityStatus !== "busy"
                      ? "bg-[#1D6B43] text-white"
                      : "bg-white/15 text-white/80"
                  }`}
                >
                  {currentUser.availabilityStatus !== "busy"
                    ? "Đang hiển thị công khai"
                    : "Đang tạm ẩn"}
                </span>
              </div>
              <h2 className="font-display mt-1.5 text-base font-bold">
                Hiển thị dành cho khách &amp; Giáo sư quốc tế
              </h2>
              <p className="mt-0.5 text-xs text-white/75">
                Thông tin học thuật, hướng nghiên cứu và grant của bạn được công khai để đối tác quốc tế xem và chủ động liên hệ.
              </p>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-[#1B1916]">
                      {currentUser.name}
                    </div>
                    <div className="mt-0.5 text-xs text-[#68635A]">
                      {currentUser.title} · {currentUser.faculty}
                    </div>
                  </div>
                  <AvailabilityBadge status={currentUser.availabilityStatus} />
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs text-[#1B1916]">
                  <Mail className="h-3.5 w-3.5 text-[#6B4FD8]" aria-hidden="true" />
                  <span className="font-medium">{currentUser.email}</span>
                </div>

                {currentUser.researchInterests.length > 0 ? (
                  <div className="mt-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#68635A]">
                      <BookOpen className="h-3 w-3 text-[#6B4FD8]" aria-hidden="true" />
                      Hướng nghiên cứu công khai
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {currentUser.researchInterests.map((interest) => (
                        <span
                          key={interest}
                          className="rounded-md border border-[#D5C9FA] bg-[#F1EDFD] px-2 py-0.5 text-[11px] font-medium text-[#6B4FD8]"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-[#E7DFD2] pt-3 text-xs text-[#68635A] tabular-nums">
                  <span>
                    <FolderKanban
                      className="mr-1 inline h-3.5 w-3.5 text-[#1B1916]"
                      aria-hidden="true"
                    />
                    Grant / Đề tài:{" "}
                    <strong className="text-[#1B1916]">
                      {visibleProjects.length}
                    </strong>
                  </span>
                  <span>
                    <Users
                      className="mr-1 inline h-3.5 w-3.5 text-[#1B1916]"
                      aria-hidden="true"
                    />
                    Công bố:{" "}
                    <strong className="text-[#1B1916]">
                      {currentUser.publicationsCount ?? 0}
                    </strong>
                  </span>
                </div>
              </div>

              <Link
                href="/collaboration?tab=talent"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7DFD2] bg-white px-4 py-2.5 text-xs font-bold text-[#1B1916] transition-colors hover:border-[#6B4FD8] hover:text-[#6B4FD8]"
              >
                <Globe2 className="h-3.5 w-3.5 text-[#6B4FD8]" aria-hidden="true" />
                Xem danh bạ Hồ sơ công khai
              </Link>
            </div>
          </section>

          <section className="rexcel-card p-5">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#1B1916]">
              <Send className="h-4 w-4 text-[#6B4FD8]" aria-hidden="true" />
              Hoạt động kết nối gần đây ({collaborationRequests.length})
            </h2>
            <div className="mt-3 space-y-2.5">
              {collaborationRequests.slice(0, 4).map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#1B1916]">
                      {req.targetName}
                    </span>
                    <span className="rounded-full bg-[#D8F1E3] px-2 py-0.5 text-[10px] font-semibold text-[#1D6B43]">
                      Đã gửi
                    </span>
                  </div>
                  <p className="mt-1 text-[#68635A]">{req.message}</p>
                  <div className="mt-1 text-[11px] text-[#68635A]">
                    Từ: {req.senderName} · {req.createdAt}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
