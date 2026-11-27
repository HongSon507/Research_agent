"use client";

import React from "react";
import { ShieldAlert, UserCheck, UserX } from "lucide-react";
import { useRexcel } from "@/context/RexcelContext";
import { ROLE_META } from "@/mock/data";
import { Role } from "@/types/rexcel";
import { RoleBadge } from "@/components/ui/StatusBadge";

const ROLES: Role[] = [
  "research_office",
  "pi",
  "member",
  "leadership",
  "admin",
];

export default function UsersAdminPage() {
  const {
    currentRole,
    users,
    projects,
    switchRole,
    updateUserRole,
    toggleUserStatus,
  } = useRexcel();

  const isAdmin = currentRole === "admin";

  const recentSystemAudit = projects
    .flatMap((p) =>
      p.auditLog.map((a) => ({
        ...a,
        projectCode: p.code,
      }))
    )
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1B1916] sm:text-3xl">
          Quản lý người dùng & Phân quyền (FR-04)
        </h1>
        <p className="mt-1 text-sm text-[#68635A]">
          Gán vai trò truy cập hệ thống (RBAC) và theo dõi nhật ký thao tác toàn trường.
        </p>
      </div>

      {!isAdmin ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#F6C89F] bg-[#FDE5CF]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-[#9A4E12]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Quyền truy cập bị giới hạn (FR-03):</strong> Chỉ vai trò{" "}
              <strong>Admin</strong> mới có quyền chỉnh sửa tài khoản và phân quyền.
            </div>
          </div>
          <button
            type="button"
            onClick={() => switchRole("admin")}
            className="shrink-0 cursor-pointer rounded-xl bg-[#475569] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#334155]"
          >
            Chuyển sang Admin
          </button>
        </div>
      ) : null}

      <section className="rexcel-card p-5">
        <h2
          id="users-table-heading"
          className="font-display text-base font-bold text-[#1B1916]"
        >
          Danh sách tài khoản ({users.length})
        </h2>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="users-table-heading"
          className="table-wrapper mt-4"
        >
          <table className="rexcel-table text-left text-sm">
            <thead>
              <tr className="text-xs font-semibold text-[#6A665E]">
                <th className="rounded-tl-xl px-3.5 py-2.5">Họ và tên</th>
                <th className="px-3.5 py-2.5">Email & Đơn vị</th>
                <th className="px-3.5 py-2.5">Vai trò hiện tại</th>
                <th className="px-3.5 py-2.5">Trạng thái</th>
                <th className="rounded-tr-xl px-3.5 py-2.5 text-right">
                  Phân quyền
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE3D7]">
              {users.map((u) => (
                <tr key={u.id}>
                  <th className="px-3.5 py-3 font-semibold text-[#22201C]">
                    {u.name}
                    <div className="text-xs font-normal text-[#6A665E]">
                      {u.title}
                    </div>
                  </th>
                  <td data-label="Email & Đơn vị" className="px-3.5 py-3 text-xs">
                    <div className="text-[#22201C]">{u.email}</div>
                    <div className="text-[#6A665E]">{u.faculty}</div>
                  </td>
                  <td data-label="Vai trò" className="whitespace-nowrap px-3.5 py-3">
                    <RoleBadge role={u.role} />
                  </td>
                  <td data-label="Trạng thái" className="whitespace-nowrap px-3.5 py-3">
                    {u.active ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#D8F1E3] px-2.5 py-0.5 text-xs font-medium text-[#1D6B43]">
                        <UserCheck className="h-3 w-3" aria-hidden="true" />
                        Hoạt động
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE4E0] px-2.5 py-0.5 text-xs font-medium text-[#A23A27]">
                        <UserX className="h-3 w-3" aria-hidden="true" />
                        Tạm khóa
                      </span>
                    )}
                  </td>
                  <td data-label="Phân quyền" className="whitespace-nowrap px-3.5 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <label htmlFor={`role-${u.id}`} className="sr-only">
                        Vai trò của {u.name}
                      </label>
                      <select
                        id={`role-${u.id}`}
                        disabled={!isAdmin}
                        value={u.role}
                        onChange={(e) =>
                          updateUserRole(u.id, e.target.value as Role)
                        }
                        className="rounded-lg border border-[#EAE3D7] bg-[#FBF8F3] px-2.5 py-1 text-xs font-medium text-[#22201C] disabled:opacity-50"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].shortLabel}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => toggleUserStatus(u.id)}
                        className="cursor-pointer rounded-lg border border-[#EAE3D7] bg-white px-2.5 py-1 text-xs font-medium text-[#6A665E] hover:bg-[#F4EFE6] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {u.active ? "Khóa" : "Mở khóa"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[#EAE3D7] bg-white p-5">
        <h2 className="text-base font-semibold text-[#22201C]">
          Nhật ký thao tác hệ thống gần đây (FR-05)
        </h2>
        <div className="mt-3 space-y-2.5">
          {recentSystemAudit.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE3D7] bg-[#FBF8F3] px-3.5 py-2.5 text-xs"
            >
              <div>
                <span className="font-bold text-[#6B4FD8]">
                  [{entry.projectCode}]
                </span>{" "}
                <strong className="text-[#22201C]">{entry.action}</strong> —{" "}
                <span className="text-[#6A665E]">{entry.detail}</span>
              </div>
              <div className="text-[#6A665E] tabular-nums">
                {entry.actorName} · {entry.timestamp}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
