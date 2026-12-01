"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Check,
  FolderKanban,
  Globe2,
  Mail,
  Search,
  Send,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useRexcel } from "@/context/RexcelContext";
import { AVAILABILITY_META, FACULTIES, formatVnd } from "@/mock/data";
import { AvailabilityStatus } from "@/types/rexcel";
import {
  AvailabilityBadge,
  ProjectStatusBadge,
  UserAvatar,
} from "@/components/ui/StatusBadge";
import { NativeDialog } from "@/components/ui/NativeDialog";

type CollabTab = "projects" | "talent";
type PublicStatusFilter = "all" | Exclude<AvailabilityStatus, "busy">;

function CollaborationContent() {
  const searchParams = useSearchParams();
  const {
    currentUser,
    projects,
    users,
    collaborationRequests,
    sendJoinProjectRequest,
    inviteMemberToProject,
  } = useRexcel();

  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<CollabTab>(
    initialTab === "talent" ? "talent" : "projects"
  );
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const qTab = searchParams.get("tab");
    if (qTab === "talent" || qTab === "projects") {
      setActiveTab(qTab);
    } else if (qTab) {
      setActiveTab("projects");
    }
  }, [searchParams]);

  const [query, setQuery] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<PublicStatusFilter>("all");

  // Modal states
  const [applyProjectId, setApplyProjectId] = useState<string | null>(null);
  const [applyRole, setApplyRole] = useState("");
  const [applyMessage, setApplyMessage] = useState("");

  const [inviteUserId, setInviteUserId] = useState<string | null>(null);
  const [inviteProjectId, setInviteProjectId] = useState<string>("REX-2026-01");
  const [inviteMessage, setInviteMessage] = useState("");

  const recruitingProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (!p.recruitingMembers) return false;
      if (facultyFilter !== "all" && p.faculty !== facultyFilter) return false;
      if (q) {
        const hay = `${p.code} ${p.title} ${p.domain} ${p.piName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, facultyFilter, query]);

  const publicProfiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (!u.active || u.availabilityStatus === "busy") {
        return false;
      }
      if (statusFilter !== "all" && u.availabilityStatus !== statusFilter) {
        return false;
      }
      if (facultyFilter !== "all" && u.faculty !== facultyFilter) return false;
      if (q) {
        const hay =
          `${u.name} ${u.title} ${u.faculty} ${u.skills.join(" ")} ${u.researchInterests.join(" ")} ${u.bio}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, statusFilter, facultyFilter, query]);

  const tabsList: { id: CollabTab; label: string; count: number }[] = [
    {
      id: "projects",
      label: "Đề tài / Grant đang tuyển thành viên",
      count: recruitingProjects.length,
    },
    {
      id: "talent",
      label: "Hồ sơ Giảng viên & Thành viên công khai",
      count: publicProfiles.length,
    },
  ];

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % tabsList.length;
    else if (e.key === "ArrowLeft")
      next = (idx - 1 + tabsList.length) % tabsList.length;
    else return;
    e.preventDefault();
    const t = tabsList[next];
    setActiveTab(t.id);
    tabRefs.current[t.id]?.focus();
  };

  const selectedApplyProject = projects.find((p) => p.id === applyProjectId);
  const selectedInviteUser = users.find((u) => u.id === inviteUserId);

  const hasSentForTarget = (targetId: string) =>
    collaborationRequests.some(
      (r) => r.targetId === targetId && r.senderName === currentUser.name
    );

  const publicFacultyCount = useMemo(
    () =>
      users.filter(
        (u) =>
          u.active &&
          (u.role === "pi" || u.role === "leadership") &&
          u.availabilityStatus !== "busy"
      ).length,
    [users]
  );

  const seekingTeamCount = useMemo(
    () =>
      users.filter(
        (u) => u.active && u.availabilityStatus === "seeking_team"
      ).length,
    [users]
  );

  return (
    <div className="space-y-6">
      {/* Editorial Hero */}
      <section className="rexcel-card overflow-hidden">
        <div className="grid grid-cols-1 gap-6 bg-[#1B1916] p-6 text-white lg:grid-cols-12 lg:p-7">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#C8BAFA]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Public Faculty Showcase & Research Matching
            </div>
            <h1 className="font-display mt-3 text-2xl font-bold leading-tight sm:text-3xl">
              Hồ sơ Giảng viên công khai & Matching nhóm nghiên cứu
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">
              Công khai thông tin giảng viên, hướng nghiên cứu và các đề
              tài/grant để đối tác &amp; giáo sư quốc tế dễ dàng tìm hiểu kết
              nối, đồng thời hỗ trợ ghép nhóm nghiên cứu nội bộ.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="text-xs text-white/70">Đề tài mở tuyển</div>
              <div className="font-display mt-1.5 text-2xl font-bold tabular-nums">
                {projects.filter((p) => p.recruitingMembers).length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="text-xs text-white/70">
                Hồ sơ Giảng viên công khai
              </div>
              <div className="font-display mt-1.5 text-2xl font-bold text-[#C8BAFA] tabular-nums">
                {publicFacultyCount}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="text-xs text-white/70">Đang tìm nhóm</div>
              <div className="font-display mt-1.5 text-2xl font-bold text-[#8FE3B4] tabular-nums">
                {seekingTeamCount}
              </div>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <search className="border-t border-[#E7DFD2] bg-white p-4">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 gap-3 md:grid-cols-12"
          >
            <div
              className={
                activeTab === "talent" ? "md:col-span-5" : "md:col-span-6"
              }
            >
              <label htmlFor="collab-search" className="sr-only">
                Tìm kiếm đề tài, hướng nghiên cứu, kỹ năng hoặc giảng viên
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68635A]"
                  aria-hidden="true"
                />
                <input
                  id="collab-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo kỹ năng (PyTorch, FTIR...), hướng nghiên cứu, tên giảng viên, đề tài..."
                  className="w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] py-2 pl-9 pr-3 text-sm text-[#1B1916]"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="collab-faculty" className="sr-only">
                Lọc theo Khoa / Viện
              </label>
              <select
                id="collab-faculty"
                value={facultyFilter}
                onChange={(e) => setFacultyFilter(e.target.value)}
                className="w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
              >
                <option value="all">Tất cả Khoa / Viện</option>
                {FACULTIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            {activeTab === "talent" ? (
              <div className="md:col-span-2">
                <label htmlFor="collab-status" className="sr-only">
                  Lọc theo trạng thái kết nối
                </label>
                <select
                  id="collab-status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as PublicStatusFilter)
                  }
                  className="w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
                >
                  <option value="all">Mọi trạng thái</option>
                  <option value="seeking_team">Đang tìm nhóm</option>
                  <option value="recruiting">Đang tuyển thành viên</option>
                  <option value="open_global_collab">
                    Mở kết nối quốc tế
                  </option>
                </select>
              </div>
            ) : null}

            <div
              className={`flex items-center justify-end text-xs text-[#68635A] ${
                activeTab === "talent" ? "md:col-span-2" : "md:col-span-3"
              }`}
            >
              <span>
                Trạng thái của bạn:{" "}
                <strong className="text-[#1B1916]">
                  {AVAILABILITY_META[currentUser.availabilityStatus].shortLabel}
                </strong>
              </span>
            </div>
          </form>
        </search>
      </section>

      {/* Tabs Container */}
      <div className="rexcel-card overflow-hidden">
        <div
          role="tablist"
          aria-label="Danh mục Matching và Hồ sơ công khai"
          className="tablist px-4 pt-1"
        >
          {tabsList.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`collab-tab-${tab.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {/* Tab 1: Recruiting Projects */}
        <div
          role="tabpanel"
          aria-labelledby="collab-tab-projects"
          hidden={activeTab !== "projects"}
        >
          <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
            {recruitingProjects.map((p) => {
              const applied = hasSentForTarget(p.id);
              return (
                <article
                  key={p.id}
                  className="rexcel-card-hover flex flex-col justify-between rounded-2xl border border-[#E7DFD2] bg-[#F7F4EE] p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#6B4FD8]">
                          {p.code}
                        </span>
                        <ProjectStatusBadge status={p.status} />
                      </div>
                      {p.openForInternationalCollab ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F1EDFD] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B4FD8]">
                          <Globe2 className="h-3 w-3" aria-hidden="true" />
                          Công khai kết nối quốc tế
                        </span>
                      ) : null}
                    </div>

                    <Link
                      href={`/projects/${p.id}`}
                      className="font-display mt-3 block text-base font-bold leading-snug text-[#1B1916] hover:text-[#6B4FD8]"
                    >
                      {p.title}
                    </Link>

                    <p className="mt-1.5 text-xs leading-relaxed text-[#68635A]">
                      {p.description}
                    </p>

                    <div className="mt-3 rounded-xl border border-[#E7DFD2] bg-white p-3">
                      <div className="text-[11px] font-bold text-[#C9821F]">
                        Vị trí đang tuyển:
                      </div>
                      {p.openPositions?.map((pos) => (
                        <div key={pos.id} className="mt-1">
                          <div className="text-xs font-semibold text-[#1B1916]">
                            {pos.role} ({pos.slots} suất)
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {pos.skills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-md bg-[#F7F4EE] px-2 py-0.5 text-[11px] font-medium text-[#1B1916]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7DFD2] pt-3.5">
                    <div className="flex items-center gap-2">
                      <UserAvatar name={p.piName} role="pi" size="sm" />
                      <div className="text-xs">
                        <div className="font-semibold text-[#1B1916]">
                          {p.piName}
                        </div>
                        <div className="text-[#68635A]">
                          {p.faculty} · {formatVnd(p.budgetApproved)}
                        </div>
                      </div>
                    </div>

                    {applied ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[#D8F1E3] px-3 py-2 text-xs font-bold text-[#1D6B43]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Đã gửi ứng tuyển
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setApplyProjectId(p.id);
                          setApplyRole(
                            p.openPositions?.[0]?.role ?? "Thành viên nghiên cứu"
                          );
                          setApplyMessage(
                            `Tôi quan tâm tham gia đề tài ${p.code} với thế mạnh về ${currentUser.skills.slice(0, 2).join(", ")}.`
                          );
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B1916] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#332F29]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Ứng tuyển tham gia
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
            {recruitingProjects.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-[#E7DFD2] p-8 text-center text-sm text-[#68635A]">
                Không tìm thấy đề tài / grant đang tuyển phù hợp với bộ lọc hiện tại.
              </div>
            ) : null}
          </div>
        </div>

        {/* Tab 2: Public Academic Profiles & Talent Seeking Team */}
        <div
          role="tabpanel"
          aria-labelledby="collab-tab-talent"
          hidden={activeTab !== "talent"}
        >
          <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
            {publicProfiles.map((u) => {
              const invited = hasSentForTarget(u.id);
              const activeGrantsCount = projects.filter(
                (p) => p.piId === u.id || p.members.includes(u.name)
              ).length;
              return (
                <article
                  key={u.id}
                  className="rexcel-card-hover flex flex-col justify-between rounded-2xl border border-[#E7DFD2] bg-[#F7F4EE] p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <UserAvatar name={u.name} role={u.role} size="md" />
                        <div>
                          <h3 className="font-display text-base font-bold text-[#1B1916]">
                            {u.name}
                          </h3>
                          <div className="text-xs text-[#68635A]">
                            {u.title} · {u.faculty}
                          </div>
                        </div>
                      </div>
                      <AvailabilityBadge status={u.availabilityStatus} />
                    </div>

                    {u.availabilityNote ? (
                      <div className="mt-3 rounded-xl border border-[#E7DFD2] bg-white px-3 py-2 text-xs font-medium text-[#1B1916]">
                        &ldquo;{u.availabilityNote}&rdquo;
                      </div>
                    ) : null}

                    <p className="mt-2.5 text-xs leading-relaxed text-[#68635A]">
                      {u.bio}
                    </p>

                    {u.researchInterests.length > 0 ? (
                      <div className="mt-3">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6B4FD8]">
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          Hướng nghiên cứu công khai
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {u.researchInterests.map((topic) => (
                            <span
                              key={topic}
                              className="rounded-md border border-[#D5C9FA] bg-[#F1EDFD] px-2 py-0.5 text-[11px] font-medium text-[#6B4FD8]"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {u.skills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md border border-[#E7DFD2] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1B1916]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7DFD2] pt-3.5">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#68635A] tabular-nums">
                      <span>
                        <FolderKanban
                          className="mr-1 inline h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        {activeGrantsCount} grant / đề tài
                      </span>
                      <span>
                        <Users
                          className="mr-1 inline h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        {u.publicationsCount ?? 0} công bố
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${u.email}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DFD2] bg-white px-3 py-2 text-xs font-semibold text-[#1B1916] transition-colors hover:border-[#6B4FD8] hover:text-[#6B4FD8]"
                        title={`Gửi email tới ${u.email}`}
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        Liên hệ
                      </a>

                      {u.id === currentUser.id ? (
                        <Link
                          href="/workspace"
                          className="text-xs font-semibold text-[#6B4FD8] hover:underline"
                        >
                          Hồ sơ của bạn →
                        </Link>
                      ) : invited ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-[#D8F1E3] px-3 py-2 text-xs font-bold text-[#1D6B43]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Đã gửi lời mời
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setInviteUserId(u.id);
                            setInviteMessage(
                              `Mời ${u.name} tham gia nhóm nghiên cứu của chúng tôi nhờ thế mạnh về ${u.skills.slice(0, 2).join(", ")}.`
                            );
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B1916] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#332F29]"
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Mời vào nhóm
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            {publicProfiles.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-[#E7DFD2] p-8 text-center text-sm text-[#68635A]">
                Không có hồ sơ công khai nào khớp với bộ lọc hiện tại.
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Modal 1: Apply to Join Project */}
      <NativeDialog
        open={Boolean(selectedApplyProject)}
        onClose={() => setApplyProjectId(null)}
        title={`Ứng tuyển tham gia ${selectedApplyProject?.code ?? ""}`}
        subtitle={selectedApplyProject?.title}
      >
        {selectedApplyProject ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJoinProjectRequest(
                selectedApplyProject.id,
                applyRole,
                applyMessage
              );
              setApplyProjectId(null);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="apply-role" className="block text-sm font-semibold">
                Vị trí ứng tuyển
              </label>
              <input
                id="apply-role"
                type="text"
                required
                value={applyRole}
                onChange={(e) => setApplyRole(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="apply-msg" className="block text-sm font-semibold">
                Giới thiệu kinh nghiệm &amp; đóng góp dự kiến
              </label>
              <textarea
                id="apply-msg"
                rows={3}
                required
                autoFocus
                value={applyMessage}
                onChange={(e) => setApplyMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApplyProjectId(null)}
                className="cursor-pointer rounded-xl border border-[#E7DFD2] px-4 py-2 text-sm"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-[#6B4FD8] px-4 py-2 text-sm font-semibold text-white"
              >
                Gửi yêu cầu tham gia
              </button>
            </div>
          </form>
        ) : null}
      </NativeDialog>

      {/* Modal 2: Invite Seeking Member */}
      <NativeDialog
        open={Boolean(selectedInviteUser)}
        onClose={() => setInviteUserId(null)}
        title={`Mời ${selectedInviteUser?.name ?? ""} vào nhóm`}
        subtitle={selectedInviteUser?.faculty}
      >
        {selectedInviteUser ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              inviteMemberToProject(
                selectedInviteUser.id,
                inviteProjectId,
                inviteMessage
              );
              setInviteUserId(null);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="inv-proj" className="block text-sm font-semibold">
                Chọn đề tài mời tham gia
              </label>
              <select
                id="inv-proj"
                value={inviteProjectId}
                onChange={(e) => setInviteProjectId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inv-msg" className="block text-sm font-semibold">
                Lời mời hợp tác
              </label>
              <textarea
                id="inv-msg"
                rows={3}
                required
                autoFocus
                value={inviteMessage}
                onChange={(e) => setInviteMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInviteUserId(null)}
                className="cursor-pointer rounded-xl border border-[#E7DFD2] px-4 py-2 text-sm"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-[#1B1916] px-4 py-2 text-sm font-semibold text-white"
              >
                Gửi lời mời
              </button>
            </div>
          </form>
        ) : null}
      </NativeDialog>
    </div>
  );
}

export default function CollaborationPage() {
  return (
    <Suspense
      fallback={
        <div className="rexcel-card p-8 text-sm text-[#68635A]">
          Đang tải hồ sơ công khai &amp; Matching...
        </div>
      }
    >
      <CollaborationContent />
    </Suspense>
  );
}
