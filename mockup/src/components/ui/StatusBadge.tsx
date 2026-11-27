"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  FolderCheck,
  SearchCheck,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AvailabilityStatus, MilestoneStatus, ProjectStatus, Role } from "@/types/rexcel";
import { AVAILABILITY_META, getInitials, ROLE_META } from "@/mock/data";

const PROJECT_STATUS_STYLES: Record<
  ProjectStatus,
  { label: string; bg: string; fg: string; icon: React.ReactNode }
> = {
  Draft: {
    label: "Bản nháp",
    bg: "bg-[#F2ECE2] border-[#E7DFD2]",
    fg: "text-[#68635A]",
    icon: <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  Submitted: {
    label: "Đã gửi",
    bg: "bg-[#EAF2FD] border-[#C5DCFA]",
    fg: "text-[#2D6FCB]",
    icon: <Send className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  "Under Review": {
    label: "Đang xét duyệt",
    bg: "bg-[#FDE5CF] border-[#F6C89F]",
    fg: "text-[#9A4E12]",
    icon: <SearchCheck className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  Approved: {
    label: "Đã phê duyệt",
    bg: "bg-[#D8F1E3] border-[#B2E1C7]",
    fg: "text-[#1D6B43]",
    icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  Rejected: {
    label: "Từ chối",
    bg: "bg-[#FBE4E0] border-[#F4C2B9]",
    fg: "text-[#A23A27]",
    icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  "In Progress": {
    label: "Đang thực hiện",
    bg: "bg-[#F1EDFD] border-[#DDD3FA]",
    fg: "text-[#6B4FD8]",
    icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  Completed: {
    label: "Hoàn thành",
    bg: "bg-[#D8F1E3] border-[#B2E1C7]",
    fg: "text-[#1D6B43]",
    icon: <FolderCheck className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  Closed: {
    label: "Đã đóng",
    bg: "bg-[#F2ECE2] border-[#E7DFD2]",
    fg: "text-[#1B1916]",
    icon: <FolderCheck className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const cfg = PROJECT_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.fg}`}
    >
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
}

export function MilestoneStatusBadge({
  status,
  daysOverdue,
}: {
  status: MilestoneStatus;
  daysOverdue?: number;
}) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#B2E1C7] bg-[#D8F1E3] px-2.5 py-0.5 text-xs font-medium text-[#1D6B43]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Hoàn thành
      </span>
    );
  }
  if (status === "overdue") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#F4C2B9] bg-[#FBE4E0] px-2.5 py-0.5 text-xs font-semibold text-[#A23A27]">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Quá hạn {daysOverdue ? `${daysOverdue} ngày` : ""}
      </span>
    );
  }
  if (status === "in_progress") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#DDD3FA] bg-[#F1EDFD] px-2.5 py-0.5 text-xs font-medium text-[#6B4FD8]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Đang thực hiện
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#E7DFD2] bg-[#F2ECE2] px-2.5 py-0.5 text-xs font-medium text-[#68635A]">
      Chưa bắt đầu
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  const meta = ROLE_META[role];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E7DFD2] px-2.5 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: meta.bgSoft, color: meta.color }}
    >
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: meta.color }}
        aria-hidden="true"
      />
      {meta.shortLabel}
    </span>
  );
}

export function AvailabilityBadge({
  status,
  showPulse = true,
}: {
  status: AvailabilityStatus;
  showPulse?: boolean;
}) {
  const meta = AVAILABILITY_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold"
      style={{
        backgroundColor: meta.bgSoft,
        color: meta.color,
        borderColor: meta.borderColor,
      }}
    >
      <span
        className={`h-2 w-2 rounded-full ${showPulse && meta.pulse ? "status-pulse" : ""}`}
        style={{ backgroundColor: meta.color }}
        aria-hidden="true"
      />
      {meta.shortLabel}
    </span>
  );
}

export function UserAvatar({
  name,
  role,
  size = "md",
}: {
  name: string;
  role: Role;
  size?: "sm" | "md" | "lg";
}) {
  const meta = ROLE_META[role];
  const dims =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-12 w-12 text-base"
      : "h-10 w-10 text-sm";
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-display font-bold ring-1 ring-inset ${dims}`}
      style={{
        backgroundColor: meta.bgSoft,
        color: meta.color,
        borderColor: meta.color,
      }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

export function AiFactOrPredictionBadge({
  kind,
}: {
  kind: "fact" | "prediction";
}) {
  if (kind === "fact") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#B2E1C7] bg-[#D8F1E3] px-2 py-0.5 text-xs font-semibold text-[#1D6B43]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Sự kiện
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#F6C89F] bg-[#FDE5CF] px-2 py-0.5 text-xs font-semibold text-[#9A4E12]">
      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
      Dự đoán / Rủi ro
    </span>
  );
}
