"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  AVAILABILITY_META,
  INITIAL_COLLABORATION_REQUESTS,
  INITIAL_INTERNATIONAL_PROFESSORS,
  INITIAL_PROJECTS,
  INITIAL_USERS,
  ROLE_META,
} from "@/mock/data";
import {
  AuditLogEntry,
  AvailabilityStatus,
  CollaborationRequest,
  DeliverableStatus,
  Disbursement,
  InternationalProfessor,
  Milestone,
  ProjectDocument,
  Publication,
  ResearchProject,
  Role,
  User,
} from "@/types/rexcel";

interface CreateProjectInput {
  title: string;
  description: string;
  faculty: string;
  domain: string;
  members: string[];
  startDate: string;
  endDate: string;
  budgetApproved: number;
}

export function canAccessDashboard(role: Role): boolean {
  return role === "research_office" || role === "leadership";
}

export function canAccessAiAgent(role: Role): boolean {
  return role === "research_office" || role === "leadership";
}

export function getDefaultRouteForRole(role: Role): string {
  if (role === "research_office" || role === "leadership") return "/";
  if (role === "pi" || role === "member") return "/workspace";
  return "/users";
}

interface RexcelContextValue {
  currentRole: Role;
  currentUser: User;
  isLoggedOut: boolean;
  projects: ResearchProject[];
  visibleProjects: ResearchProject[];
  users: User[];
  internationalProfessors: InternationalProfessor[];
  collaborationRequests: CollaborationRequest[];
  toastMessage: string | null;
  clearToast: () => void;
  notify: (message: string) => void;
  switchRole: (role: Role) => void;
  loginAs: (role: Role) => void;
  logout: () => void;
  updateMyAvailability: (status: AvailabilityStatus, note?: string) => void;
  toggleProjectRecruiting: (projectId: string) => void;
  sendJoinProjectRequest: (projectId: string, roleTitle: string, message: string) => void;
  inviteMemberToProject: (userId: string, projectId: string, message: string) => void;
  inviteInternationalProfessor: (profId: string, projectId: string, message: string) => void;
  createProject: (input: CreateProjectInput, submitNow: boolean) => ResearchProject;
  submitDraftProject: (projectId: string) => void;
  reviewProject: (
    projectId: string,
    decision: "approve" | "request_changes" | "reject",
    note: string
  ) => void;
  addMilestone: (projectId: string, milestone: Omit<Milestone, "id">) => void;
  updateMilestone: (
    projectId: string,
    milestoneId: string,
    updates: Partial<Milestone>
  ) => void;
  addDisbursement: (
    projectId: string,
    disbursement: Omit<Disbursement, "id">
  ) => void;
  updateDeliverable: (
    projectId: string,
    deliverableId: string,
    status: DeliverableStatus,
    evidenceName?: string
  ) => void;
  addPublication: (projectId: string, pub: Omit<Publication, "id">) => void;
  uploadDocument: (
    projectId: string,
    doc: Omit<ProjectDocument, "id" | "uploadedBy" | "uploadedAt">
  ) => void;
  submitClosure: (projectId: string, summary: string) => void;
  reviewClosure: (
    projectId: string,
    decision: "approve" | "request_changes" | "reject",
    note: string
  ) => void;
  updateUserRole: (userId: string, role: Role) => void;
  toggleUserStatus: (userId: string) => void;
}

const RexcelContext = createContext<RexcelContextValue | null>(null);

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getVisibleProjectsForUser(
  role: Role,
  user: User,
  projects: ResearchProject[]
): ResearchProject[] {
  if (role === "research_office" || role === "leadership" || role === "admin") {
    return projects;
  }
  if (role === "pi") {
    return projects.filter(
      (p) => p.piId === user.id || p.members.includes(user.name)
    );
  }
  return projects.filter((p) => p.members.includes(user.name));
}

export function RexcelProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [projects, setProjects] = useState<ResearchProject[]>(INITIAL_PROJECTS);
  const [internationalProfessors] = useState<InternationalProfessor[]>(
    INITIAL_INTERNATIONAL_PROFESSORS
  );
  const [collaborationRequests, setCollaborationRequests] = useState<
    CollaborationRequest[]
  >(INITIAL_COLLABORATION_REQUESTS);
  const [currentRole, setCurrentRole] = useState<Role>("research_office");
  const [isLoggedOut, setIsLoggedOut] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentUser = useMemo(() => {
    const match = users.find((u) => u.role === currentRole && u.active);
    return match ?? users[0];
  }, [users, currentRole]);

  const visibleProjects = useMemo(
    () => getVisibleProjectsForUser(currentRole, currentUser, projects),
    [currentRole, currentUser, projects]
  );

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3600);
  }, []);

  const clearToast = useCallback(() => setToastMessage(null), []);

  const switchRole = useCallback(
    (role: Role) => {
      setCurrentRole(role);
      setIsLoggedOut(false);
      notify(`Đã chuyển góc nhìn sang ${ROLE_META[role].shortLabel}`);
    },
    [notify]
  );

  const loginAs = useCallback(
    (role: Role) => {
      setCurrentRole(role);
      setIsLoggedOut(false);
      notify(`Đăng nhập thành công với vai trò ${ROLE_META[role].shortLabel}`);
    },
    [notify]
  );

  const logout = useCallback(() => {
    setIsLoggedOut(true);
  }, []);

  const makeAuditEntry = useCallback(
    (action: string, detail: string): AuditLogEntry => ({
      id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowTimestamp(),
      actorName: currentUser.name,
      actorRole: currentRole,
      action,
      detail,
    }),
    [currentUser.name, currentRole]
  );

  const updateMyAvailability = useCallback(
    (status: AvailabilityStatus, note?: string) => {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                availabilityStatus: status,
                availabilityNote:
                  note !== undefined ? note : u.availabilityNote,
              }
            : u
        )
      );
      notify(
        `Đã cập nhật trạng thái kết nối: ${AVAILABILITY_META[status].shortLabel}`
      );
    },
    [currentUser.id, notify]
  );

  const toggleProjectRecruiting = useCallback(
    (projectId: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const next = !p.recruitingMembers;
          return {
            ...p,
            recruitingMembers: next,
            auditLog: [
              makeAuditEntry(
                next ? "Mở tuyển thành viên" : "Đóng tuyển thành viên",
                `${p.code}: ${
                  next
                    ? "Hiển thị đề tài trên bảng Matching."
                    : "Tạm ngưng tuyển thêm thành viên."
                }`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify("Đã cập nhật trạng thái tuyển thành viên của đề tài.");
    },
    [makeAuditEntry, notify]
  );

  const sendJoinProjectRequest = useCallback(
    (projectId: string, roleTitle: string, message: string) => {
      const target = projects.find((p) => p.id === projectId);
      const req: CollaborationRequest = {
        id: `col-${Date.now()}`,
        type: "join_project",
        targetId: projectId,
        targetName: target?.title ?? projectId,
        projectCode: target?.code,
        senderName: currentUser.name,
        message: `[Ứng tuyển: ${roleTitle}] ${message}`,
        createdAt: nowTimestamp(),
        status: "sent",
      };
      setCollaborationRequests((prev) => [req, ...prev]);
      notify(`Đã gửi yêu cầu tham gia đề tài ${target?.code ?? projectId}.`);
    },
    [projects, currentUser.name, notify]
  );

  const inviteMemberToProject = useCallback(
    (userId: string, projectId: string, message: string) => {
      const targetUser = users.find((u) => u.id === userId);
      const targetProject = projects.find((p) => p.id === projectId);
      if (!targetUser) return;

      const req: CollaborationRequest = {
        id: `col-${Date.now()}`,
        type: "invite_member",
        targetId: userId,
        targetName: targetUser.name,
        projectCode: targetProject?.code,
        senderName: currentUser.name,
        message,
        createdAt: nowTimestamp(),
        status: "sent",
      };
      setCollaborationRequests((prev) => [req, ...prev]);

      if (targetProject) {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  auditLog: [
                    makeAuditEntry(
                      "Gửi lời mời tham gia nhóm",
                      `Mời ${targetUser.name} tham gia đề tài ${p.code}.`
                    ),
                    ...p.auditLog,
                  ],
                }
              : p
          )
        );
      }
      notify(`Đã gửi lời mời tham gia nhóm tới ${targetUser.name}.`);
    },
    [users, projects, currentUser.name, makeAuditEntry, notify]
  );

  const inviteInternationalProfessor = useCallback(
    (profId: string, projectId: string, message: string) => {
      const prof = internationalProfessors.find((pr) => pr.id === profId);
      const proj = projects.find((p) => p.id === projectId);
      if (!prof) return;

      const req: CollaborationRequest = {
        id: `col-${Date.now()}`,
        type: "invite_professor",
        targetId: profId,
        targetName: `${prof.name} (${prof.university})`,
        projectCode: proj?.code,
        senderName: currentUser.name,
        message,
        createdAt: nowTimestamp(),
        status: "sent",
      };
      setCollaborationRequests((prev) => [req, ...prev]);

      if (proj) {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  openForInternationalCollab: true,
                  auditLog: [
                    makeAuditEntry(
                      "Gửi đề xuất hợp tác quốc tế",
                      `Kết nối ${prof.name} – ${prof.university} (${prof.fundingProgram}).`
                    ),
                    ...p.auditLog,
                  ],
                }
              : p
          )
        );
      }
      notify(`Đã gửi đề xuất hợp tác quốc tế tới ${prof.name}.`);
    },
    [internationalProfessors, projects, currentUser.name, makeAuditEntry, notify]
  );

  const createProject = useCallback(
    (input: CreateProjectInput, submitNow: boolean): ResearchProject => {
      const codeNum = String(projects.length + 10).padStart(2, "0");
      const code = `REX-2026-${codeNum}`;
      const newProject: ResearchProject = {
        id: code,
        code,
        title: input.title.trim(),
        description: input.description.trim(),
        faculty: input.faculty,
        domain: input.domain,
        year: 2026,
        quarter: "Q4/2026",
        piId: currentUser.id,
        piName: currentUser.name,
        members: Array.from(new Set([currentUser.name, ...input.members])),
        startDate: input.startDate,
        endDate: input.endDate,
        budgetApproved: input.budgetApproved,
        status: submitNow ? "Submitted" : "Draft",
        recruitingMembers: true,
        openForInternationalCollab: true,
        milestones: [],
        disbursements: [],
        deliverables: [],
        publications: [],
        documents: [],
        auditLog: [
          makeAuditEntry(
            submitNow ? "Tạo & gửi đề tài xét duyệt" : "Lưu bản nháp đề tài",
            `${code}: ${input.title.trim()}`
          ),
        ],
      };

      setProjects((prev) => [newProject, ...prev]);
      notify(
        submitNow
          ? `Đã gửi đề tài ${code} tới Research Office để xét duyệt.`
          : `Đã lưu bản nháp đề tài ${code}.`
      );
      return newProject;
    },
    [projects.length, currentUser.id, currentUser.name, makeAuditEntry, notify]
  );

  const submitDraftProject = useCallback(
    (projectId: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            status: "Submitted",
            auditLog: [
              makeAuditEntry("Gửi hồ sơ xét duyệt", "Chuyển từ Draft sang Submitted."),
              ...p.auditLog,
            ],
          };
        })
      );
      notify(`Đã gửi hồ sơ đề tài ${projectId} chờ Research Office xét duyệt.`);
    },
    [makeAuditEntry, notify]
  );

  const reviewProject = useCallback(
    (
      projectId: string,
      decision: "approve" | "request_changes" | "reject",
      note: string
    ) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const nextStatus =
            decision === "approve"
              ? "In Progress"
              : decision === "reject"
              ? "Rejected"
              : "Draft";
          const actionLabel =
            decision === "approve"
              ? "Phê duyệt & kích hoạt đề tài"
              : decision === "reject"
              ? "Từ chối hồ sơ đề tài"
              : "Yêu cầu bổ sung hồ sơ";
          return {
            ...p,
            status: nextStatus,
            reviewNote: note.trim() || p.reviewNote,
            auditLog: [
              makeAuditEntry(
                actionLabel,
                note.trim() || `Chuyển trạng thái sang ${nextStatus}.`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      const toastText =
        decision === "approve"
          ? `Đã phê duyệt đề tài ${projectId} (trạng thái: In Progress).`
          : decision === "reject"
          ? `Đã từ chối đề tài ${projectId}.`
          : `Đã trả hồ sơ ${projectId} về PI để bổ sung.`;
      notify(toastText);
    },
    [makeAuditEntry, notify]
  );

  const addMilestone = useCallback(
    (projectId: string, milestone: Omit<Milestone, "id">) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const newItem: Milestone = {
            ...milestone,
            id: `ms-${Date.now()}`,
          };
          return {
            ...p,
            milestones: [...p.milestones, newItem],
            auditLog: [
              makeAuditEntry(
                "Thêm milestone mới",
                `${milestone.title} (Hạn: ${milestone.dueDate})`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify("Đã thêm milestone mới vào dự án.");
    },
    [makeAuditEntry, notify]
  );

  const updateMilestone = useCallback(
    (projectId: string, milestoneId: string, updates: Partial<Milestone>) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const target = p.milestones.find((m) => m.id === milestoneId);
          return {
            ...p,
            milestones: p.milestones.map((m) =>
              m.id === milestoneId ? { ...m, ...updates } : m
            ),
            auditLog: [
              makeAuditEntry(
                "Cập nhật tiến độ milestone",
                `${target?.title ?? milestoneId}: ${updates.status ?? "cập nhật"} (${updates.progressPercent ?? target?.progressPercent ?? 0}%)`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify("Đã cập nhật trạng thái milestone.");
    },
    [makeAuditEntry, notify]
  );

  const addDisbursement = useCallback(
    (projectId: string, disbursement: Omit<Disbursement, "id">) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const newItem: Disbursement = {
            ...disbursement,
            id: `disb-${Date.now()}`,
          };
          return {
            ...p,
            disbursements: [...p.disbursements, newItem],
            auditLog: [
              makeAuditEntry(
                "Tạo đợt giải ngân",
                `${disbursement.trancheName} (${disbursement.amount.toLocaleString("vi-VN")} VNĐ)`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify("Đã ghi nhận đợt giải ngân mới.");
    },
    [makeAuditEntry, notify]
  );

  const updateDeliverable = useCallback(
    (
      projectId: string,
      deliverableId: string,
      status: DeliverableStatus,
      evidenceName?: string
    ) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const target = p.deliverables.find((d) => d.id === deliverableId);
          return {
            ...p,
            deliverables: p.deliverables.map((d) =>
              d.id === deliverableId
                ? { ...d, status, evidenceName: evidenceName ?? d.evidenceName }
                : d
            ),
            auditLog: [
              makeAuditEntry(
                "Cập nhật deliverable",
                `${target?.title ?? deliverableId} → ${status}`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify("Đã cập nhật trạng thái deliverable.");
    },
    [makeAuditEntry, notify]
  );

  const addPublication = useCallback(
    (projectId: string, pub: Omit<Publication, "id">) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            publications: [...p.publications, { ...pub, id: `pub-${Date.now()}` }],
            auditLog: [
              makeAuditEntry(
                "Ghi nhận công bố khoa học",
                `${pub.title} (${pub.venue}, ${pub.year})`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify("Đã thêm công bố khoa học mới.");
    },
    [makeAuditEntry, notify]
  );

  const uploadDocument = useCallback(
    (
      projectId: string,
      doc: Omit<ProjectDocument, "id" | "uploadedBy" | "uploadedAt">
    ) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const newDoc: ProjectDocument = {
            ...doc,
            id: `doc-${Date.now()}`,
            uploadedBy: currentUser.name,
            uploadedAt: todayIso(),
          };
          const clearsMissing = doc.category === "Báo cáo tiến độ";
          return {
            ...p,
            missingProgressReport: clearsMissing ? false : p.missingProgressReport,
            missingReportPeriod: clearsMissing ? undefined : p.missingReportPeriod,
            documents: [newDoc, ...p.documents],
            auditLog: [
              makeAuditEntry("Tải lên tài liệu", `${doc.name} (${doc.category})`),
              ...p.auditLog,
            ],
          };
        })
      );
      notify(`Đã tải lên tài liệu "${doc.name}".`);
    },
    [currentUser.name, makeAuditEntry, notify]
  );

  const submitClosure = useCallback(
    (projectId: string, summary: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            closureSubmission: {
              submittedAt: todayIso(),
              summary: summary.trim(),
              status: "pending_review",
            },
            auditLog: [
              makeAuditEntry(
                "Gửi báo cáo tổng kết đề tài",
                summary.trim() || "Gửi hồ sơ nghiệm thu tới Research Office."
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify(`Đã gửi hồ sơ tổng kết cho đề tài ${projectId}.`);
    },
    [makeAuditEntry, notify]
  );

  const reviewClosure = useCallback(
    (
      projectId: string,
      decision: "approve" | "request_changes" | "reject",
      note: string
    ) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId || !p.closureSubmission) return p;
          const nextClosureStatus =
            decision === "approve"
              ? "approved"
              : decision === "reject"
              ? "rejected"
              : "revision_requested";
          const nextProjectStatus =
            decision === "approve" ? "Completed" : p.status;
          const actionLabel =
            decision === "approve"
              ? "Nghiệm thu & đóng đề tài"
              : decision === "reject"
              ? "Từ chối hồ sơ tổng kết"
              : "Yêu cầu bổ sung hồ sơ tổng kết";
          return {
            ...p,
            status: nextProjectStatus,
            closureSubmission: {
              ...p.closureSubmission,
              status: nextClosureStatus,
              reviewerNote: note.trim() || undefined,
            },
            auditLog: [
              makeAuditEntry(
                actionLabel,
                note.trim() || `Cập nhật kết quả tổng kết: ${nextClosureStatus}.`
              ),
              ...p.auditLog,
            ],
          };
        })
      );
      notify(
        decision === "approve"
          ? `Đã nghiệm thu & hoàn thành đề tài ${projectId}.`
          : `Đã phản hồi hồ sơ tổng kết đề tài ${projectId}.`
      );
    },
    [makeAuditEntry, notify]
  );

  const updateUserRole = useCallback(
    (userId: string, role: Role) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role } : u))
      );
      notify(`Đã cập nhật vai trò người dùng sang ${ROLE_META[role].shortLabel}.`);
    },
    [notify]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, active: !u.active } : u))
      );
      notify("Đã cập nhật trạng thái hoạt động của tài khoản.");
    },
    [notify]
  );

  return (
    <RexcelContext.Provider
      value={{
        currentRole,
        currentUser,
        isLoggedOut,
        projects,
        visibleProjects,
        users,
        internationalProfessors,
        collaborationRequests,
        toastMessage,
        clearToast,
        notify,
        switchRole,
        loginAs,
        logout,
        updateMyAvailability,
        toggleProjectRecruiting,
        sendJoinProjectRequest,
        inviteMemberToProject,
        inviteInternationalProfessor,
        createProject,
        submitDraftProject,
        reviewProject,
        addMilestone,
        updateMilestone,
        addDisbursement,
        updateDeliverable,
        addPublication,
        uploadDocument,
        submitClosure,
        reviewClosure,
        updateUserRole,
        toggleUserStatus,
      }}
    >
      {children}
    </RexcelContext.Provider>
  );
}

export function useRexcel() {
  const ctx = useContext(RexcelContext);
  if (!ctx) {
    throw new Error("useRexcel must be used within RexcelProvider");
  }
  return ctx;
}
