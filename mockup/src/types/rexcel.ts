export type Role =
  | "research_office"
  | "pi"
  | "member"
  | "leadership"
  | "admin";

export type AvailabilityStatus =
  | "seeking_team"
  | "recruiting"
  | "open_global_collab"
  | "busy";

export type ProjectStatus =
  | "Draft"
  | "Submitted"
  | "Under Review"
  | "Approved"
  | "Rejected"
  | "In Progress"
  | "Completed"
  | "Closed";

export type MilestoneStatus = "completed" | "in_progress" | "overdue" | "pending";
export type DisbursementStatus = "disbursed" | "scheduled" | "flagged";
export type DeliverableStatus = "completed" | "in_progress" | "at_risk";
export type ClosureStatus =
  | "pending_review"
  | "revision_requested"
  | "approved"
  | "rejected";

export interface User {
  id: string;
  name: string;
  email: string;
  title: string;
  faculty: string;
  role: Role;
  active: boolean;
  availabilityStatus: AvailabilityStatus;
  availabilityNote?: string;
  skills: string[];
  researchInterests: string[];
  bio: string;
  publicationsCount?: number;
}

export interface OpenPosition {
  id: string;
  role: string;
  skills: string[];
  slots: number;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  assignee: string;
  status: MilestoneStatus;
  daysOverdue?: number;
  progressPercent: number;
  evidenceName?: string;
}

export interface Disbursement {
  id: string;
  trancheName: string;
  amount: number; // VND
  date: string;
  status: DisbursementStatus;
  documentName?: string;
  warningNote?: string;
}

export interface Deliverable {
  id: string;
  title: string;
  type: "Báo cáo" | "Phần mềm / Nguyên mẫu" | "Bộ dữ liệu" | "Công bố khoa học";
  dueDate: string;
  status: DeliverableStatus;
  isKey: boolean;
  evidenceName?: string;
}

export interface Publication {
  id: string;
  title: string;
  authors: string;
  venue: string;
  year: number;
  doi: string;
}

export interface ProjectDocument {
  id: string;
  name: string;
  category:
    | "Đề cương"
    | "Báo cáo tiến độ"
    | "Chứng từ giải ngân"
    | "Minh chứng"
    | "Tổng kết";
  uploadedBy: string;
  uploadedAt: string;
  size: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: Role;
  action: string;
  detail: string;
}

export interface ClosureSubmission {
  submittedAt: string;
  summary: string;
  status: ClosureStatus;
  reviewerNote?: string;
}

export interface ResearchProject {
  id: string;
  code: string;
  title: string;
  description: string;
  faculty: string;
  domain: string;
  year: number;
  quarter: string;
  piId: string;
  piName: string;
  members: string[];
  startDate: string;
  endDate: string;
  budgetApproved: number; // VND
  status: ProjectStatus;
  missingProgressReport?: boolean;
  missingReportPeriod?: string;
  budgetAnomalyNote?: string;
  reviewNote?: string;
  recruitingMembers?: boolean;
  openPositions?: OpenPosition[];
  openForInternationalCollab?: boolean;
  preferredPartnerCountries?: string[];
  milestones: Milestone[];
  disbursements: Disbursement[];
  deliverables: Deliverable[];
  publications: Publication[];
  documents: ProjectDocument[];
  auditLog: AuditLogEntry[];
  closureSubmission?: ClosureSubmission;
}

export interface InternationalProfessor {
  id: string;
  name: string;
  title: string;
  university: string;
  country: string;
  countryCode: string;
  field: string;
  researchTopics: string[];
  collabStatus: "open_joint_grant" | "open_co_supervise" | "open_visiting";
  fundingProgram: string;
  hIndex: number;
  matchScore: number;
  summary: string;
}

export interface CollaborationRequest {
  id: string;
  type: "join_project" | "invite_member" | "invite_professor";
  targetId: string;
  targetName: string;
  projectCode?: string;
  senderName: string;
  message: string;
  createdAt: string;
  status: "sent" | "accepted";
}
