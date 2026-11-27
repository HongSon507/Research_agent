"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Award,
  Check,
  Globe2,
  GraduationCap,
  Search,
  Send,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useRexcel } from "@/context/RexcelContext";
import { AVAILABILITY_META, FACULTIES, formatVnd } from "@/mock/data";
import {
  AvailabilityBadge,
  ProjectStatusBadge,
  UserAvatar,
} from "@/components/ui/StatusBadge";
import { NativeDialog } from "@/components/ui/NativeDialog";

type CollabTab = "projects" | "professors" | "talent";

const COLLAB_STATUS_LABELS = {
  open_joint_grant: "Đồng tài trợ Joint Grant",
  open_co_supervise: "Đồng hướng dẫn & Tạp chí Q1",
  open_visiting: "Trao đổi Visiting Scholar",
};

function CollaborationContent() {
  const searchParams = useSearchParams();
  const {
    currentUser,
    projects,
    users,
    internationalProfessors,
    collaborationRequests,
    sendJoinProjectRequest,
    inviteMemberToProject,
    inviteInternationalProfessor,
  } = useRexcel();

  const initialTab = (searchParams.get("tab") as CollabTab | null) ?? "projects";
  const [activeTab, setActiveTab] = useState<CollabTab>(
    ["projects", "professors", "talent"].includes(initialTab)
      ? initialTab
      : "projects"
  );
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const qTab = searchParams.get("tab") as CollabTab | null;
    if (qTab && ["projects", "professors", "talent"].includes(qTab)) {
      setActiveTab(qTab);
    }
  }, [searchParams]);

  const [query, setQuery] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");

  // Modal states
  const [applyProjectId, setApplyProjectId] = useState<string | null>(null);
  const [applyRole, setApplyRole] = useState("");
  const [applyMessage, setApplyMessage] = useState("");

  const [inviteUserId, setInviteUserId] = useState<string | null>(null);
  const [inviteProjectId, setInviteProjectId] = useState<string>("REX-2026-01");
  const [inviteMessage, setInviteMessage] = useState("");

  const [profId, setProfId] = useState<string | null>(null);
  const [profProjectId, setProfProjectId] = useState<string>("REX-2026-01");
  const [profMessage, setProfMessage] = useState("");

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

  const filteredProfessors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return internationalProfessors.filter((pr) => {
      if (countryFilter !== "all" && pr.country !== countryFilter) return false;
      if (q) {
        const hay =
          `${pr.name} ${pr.university} ${pr.country} ${pr.field} ${pr.researchTopics.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [internationalProfessors, countryFilter, query]);

  const seekingUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (
        u.availabilityStatus !== "seeking_team" &&
        u.availabilityStatus !== "open_global_collab"
      ) {
        return false;
      }
      if (facultyFilter !== "all" && u.faculty !== facultyFilter) return false;
      if (q) {
        const hay =
          `${u.name} ${u.faculty} ${u.skills.join(" ")} ${u.researchInterests.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, facultyFilter, query]);

  const countries = useMemo(
    () => Array.from(new Set(internationalProfessors.map((p) => p.country))),
    [internationalProfessors]
  );

  const tabsList: { id: CollabTab; label: string; count: number }[] = [
    {
      id: "projects",
      label: "Đề tài đang tuyển thành viên",
      count: recruitingProjects.length,
    },
    {
      id: "professors",
      label: "Giáo sư quốc tế",
      count: filteredProfessors.length,
    },
    {
      id: "talent",
      label: "Giảng viên & Thành viên đang tìm nhóm",
      count: seekingUsers.length,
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
  const selectedProf = internationalProfessors.find((pr) => pr.id === profId);

  const hasSentForTarget = (targetId: string) =>
    collaborationRequests.some(
      (r) => r.targetId === targetId && r.senderName === currentUser.name
    );

  return (
    <div className="space-y-6">
      {/* Editorial Hero */}
      <section className="rexcel-card overflow-hidden">
        <div className="grid grid-cols-1 gap-6 bg-[#1B1916] p-6 text-white lg:grid-cols-12 lg:p-7">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#C8BAFA]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Research Matching & Global Faculty Network
            </div>
            <h1 className="font-display mt-3 text-2xl font-bold leading-tight sm:text-3xl">
              Kết nối nhóm nghiên cứu & Hợp tác Giáo sư quốc tế
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">
              Tìm kiếm thành viên đang bật trạng thái{" "}
              <strong className="text-white">Đang tìm nhóm</strong>, ứng tuyển
              vào các đề tài đang mở tuyển hoặc gửi đề xuất hợp tác trực tiếp
              tới Giáo sư tại MIT, ETH Zürich, Oxford, NUS...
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
              <div className="text-xs text-white/70">Giáo sư quốc tế</div>
              <div className="font-display mt-1.5 text-2xl font-bold text-[#C8BAFA] tabular-nums">
                {internationalProfessors.length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="text-xs text-white/70">Đang tìm nhóm</div>
              <div className="font-display mt-1.5 text-2xl font-bold text-[#8FE3B4] tabular-nums">
                {
                  users.filter(
                    (u) =>
                      u.availabilityStatus === "seeking_team" ||
                      u.availabilityStatus === "open_global_collab"
                  ).length
                }
              </div>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <search className="border-t border-[#E7DFD2] bg-white p-4">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 gap-3 md:grid-cols-4"
          >
            <div className="md:col-span-2">
              <label htmlFor="collab-search" className="sr-only">
                Tìm kiếm đề tài, kỹ năng hoặc Giáo sư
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
                  placeholder="Tìm theo kỹ năng (PyTorch, FTIR...), tên trường, đề tài..."
                  className="w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] py-2 pl-9 pr-3 text-sm text-[#1B1916]"
                />
              </div>
            </div>

            {activeTab === "professors" ? (
              <div>
                <label htmlFor="collab-country" className="sr-only">
                  Lọc theo quốc gia
                </label>
                <select
                  id="collab-country"
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm text-[#1B1916]"
                >
                  <option value="all">Tất cả quốc gia</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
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
            )}

            <div className="flex items-center justify-end text-xs text-[#68635A]">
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
          aria-label="Danh mục Matching và Hợp tác quốc tế"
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
                          Mở hợp tác quốc tế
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
          </div>
        </div>

        {/* Tab 2: International Professors */}
        <div
          role="tabpanel"
          aria-labelledby="collab-tab-professors"
          hidden={activeTab !== "professors"}
        >
          <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
            {filteredProfessors.map((prof) => {
              const invited = hasSentForTarget(prof.id);
              return (
                <article
                  key={prof.id}
                  className="rexcel-card-hover flex flex-col justify-between rounded-2xl border border-[#E7DFD2] bg-[#F7F4EE] p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1B1916] font-display text-xs font-bold text-white">
                          {prof.countryCode}
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-[#1B1916]">
                            {prof.name}
                          </h3>
                          <div className="text-xs font-semibold text-[#6B4FD8]">
                            {prof.university} · {prof.country}
                          </div>
                          <div className="text-[11px] text-[#68635A]">
                            {prof.title} · h-index: {prof.hIndex}
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-full bg-[#D8F1E3] px-2.5 py-0.5 text-xs font-bold text-[#1D6B43] tabular-nums">
                        {prof.matchScore}% match
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#D5C9FA] bg-[#F1EDFD] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B4FD8]">
                        <GraduationCap className="h-3 w-3" aria-hidden="true" />
                        {COLLAB_STATUS_LABELS[prof.collabStatus]}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E7DFD2] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#1B1916]">
                        <Award className="h-3 w-3 text-[#C9821F]" aria-hidden="true" />
                        {prof.fundingProgram}
                      </span>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#1B1916]">
                      {prof.summary}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {prof.researchTopics.map((topic) => (
                        <span
                          key={topic}
                          className="rounded-md border border-[#E7DFD2] bg-white px-2 py-0.5 text-[11px] font-medium text-[#68635A]"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E7DFD2] pt-3.5">
                    <span className="text-xs text-[#68635A]">
                      Lĩnh vực: <strong className="text-[#1B1916]">{prof.field}</strong>
                    </span>

                    {invited ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[#D8F1E3] px-3 py-2 text-xs font-bold text-[#1D6B43]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Đã gửi đề xuất
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setProfId(prof.id);
                          setProfMessage(
                            `Kính gửi ${prof.name}, chúng tôi mong muốn kết nối hợp tác trong khuôn khổ ${prof.fundingProgram}.`
                          );
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#6B4FD8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5B3FC8]"
                      >
                        <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Gửi đề xuất hợp tác
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Tab 3: Talent Pool ("Đang tìm nhóm") */}
        <div
          role="tabpanel"
          aria-labelledby="collab-tab-talent"
          hidden={activeTab !== "talent"}
        >
          <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
            {seekingUsers.map((u) => {
              const invited = hasSentForTarget(u.id);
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
                      <div className="mt-3 rounded-xl border border-[#9FD8B9] bg-[#D8F1E3]/45 px-3 py-2 text-xs font-medium text-[#1D6B43]">
                        &ldquo;{u.availabilityNote}&rdquo;
                      </div>
                    ) : null}

                    <p className="mt-2.5 text-xs leading-relaxed text-[#68635A]">
                      {u.bio}
                    </p>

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

                  <div className="mt-4 flex items-center justify-between border-t border-[#E7DFD2] pt-3.5">
                    <span className="text-xs text-[#68635A] tabular-nums">
                      <Users className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                      {u.publicationsCount ?? 0} công bố khoa học
                    </span>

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
                </article>
              );
            })}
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
                Giới thiệu kinh nghiệm & đóng góp dự kiến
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

      {/* Modal 3: Invite International Professor */}
      <NativeDialog
        open={Boolean(selectedProf)}
        onClose={() => setProfId(null)}
        title={`Đề xuất hợp tác quốc tế`}
        subtitle={
          selectedProf
            ? `${selectedProf.name} · ${selectedProf.university} (${selectedProf.country})`
            : undefined
        }
      >
        {selectedProf ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              inviteInternationalProfessor(
                selectedProf.id,
                profProjectId,
                profMessage
              );
              setProfId(null);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="prof-proj" className="block text-sm font-semibold">
                Đề tài liên kết (để gắn vào Audit Log)
              </label>
              <select
                id="prof-proj"
                value={profProjectId}
                onChange={(e) => setProfProjectId(e.target.value)}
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
              <label htmlFor="prof-msg" className="block text-sm font-semibold">
                Nội dung đề xuất hợp tác / Joint Grant
              </label>
              <textarea
                id="prof-msg"
                rows={4}
                required
                autoFocus
                value={profMessage}
                onChange={(e) => setProfMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProfId(null)}
                className="cursor-pointer rounded-xl border border-[#E7DFD2] px-4 py-2 text-sm"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-[#6B4FD8] px-4 py-2 text-sm font-semibold text-white"
              >
                Gửi đề xuất tới Giáo sư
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
          Đang tải mạng lưới Matching & Hợp tác quốc tế...
        </div>
      }
    >
      <CollaborationContent />
    </Suspense>
  );
}
