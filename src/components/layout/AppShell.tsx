"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FolderKanban,
  Globe2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  canAccessAiAgent,
  canAccessDashboard,
  getDefaultRouteForRole,
  useRexcel,
} from "@/context/RexcelContext";
import { ROLE_META } from "@/mock/data";
import { Role } from "@/types/rexcel";
import {
  AvailabilityBadge,
  RoleBadge,
  UserAvatar,
} from "@/components/ui/StatusBadge";

const ROLES_ORDER: Role[] = [
  "research_office",
  "leadership",
  "pi",
  "member",
  "admin",
];

function RexcelLogo() {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-9 w-9 shrink-0"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#1B1916" />
      <path
        d="M11 25V11h6.5a4.5 4.5 0 0 1 0 9H11"
        stroke="#F7F4EE"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 20L24.5 25"
        stroke="#A48CF5"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="25" cy="12" r="2.6" fill="#6B4FD8" />
    </svg>
  );
}

function LoginScreen() {
  const router = useRouter();
  const { loginAs } = useRexcel();
  const [email, setEmail] = useState("lananh.vu@vinuni.edu.vn");
  const [password, setPassword] = useState("rexcel-demo-2026");

  const handleLogin = (role: Role) => {
    loginAs(role);
    router.push(getDefaultRouteForRole(role));
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F4EE] px-4 py-10">
      <div className="rexcel-card grid w-full max-w-5xl gap-8 p-6 md:grid-cols-12 md:p-9">
        <div className="flex flex-col justify-between md:col-span-5">
          <div>
            <div className="inline-flex items-center gap-3">
              <RexcelLogo />
              <div>
                <span className="font-display text-xl font-bold text-[#1B1916]">
                  Rexcel
                </span>
                <span className="ml-2 rounded-full bg-[#F1EDFD] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B4FD8]">
                  Phase 1 · MVP
                </span>
              </div>
            </div>

            <h1 className="font-display mt-7 text-2xl font-bold leading-tight text-[#1B1916]">
              Hệ sinh thái quản lý & kết nối nghiên cứu đại học
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#68635A]">
              Phân tách rõ không gian làm việc cho{" "}
              <strong className="text-[#1B1916]">Research Office / Lãnh đạo</strong>{" "}
              (Portfolio Dashboard & AI Agent) và{" "}
              <strong className="text-[#1B1916]">Giảng viên / Thành viên</strong>{" "}
              (Tìm nhóm, Matching & Hợp tác Giáo sư quốc tế).
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin("research_office");
            }}
            className="mt-7 space-y-4 border-t border-[#E7DFD2] pt-6"
          >
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#1B1916]"
              >
                Email trường đại học
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3.5 py-2.5 text-sm text-[#1B1916]"
              />
            </div>
            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#1B1916]"
              >
                Mật khẩu
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7DFD2] bg-[#F7F4EE] px-3.5 py-2.5 text-sm text-[#1B1916]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1B1916] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#332F29]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Đăng nhập hệ thống
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-[#E7DFD2] bg-[#F7F4EE] p-5 md:col-span-7">
          <h2 className="font-display text-sm font-bold text-[#1B1916]">
            Vào nhanh theo vai trò demo (FR-01, FR-02, FR-03)
          </h2>
          <p className="mt-1 text-xs text-[#68635A]">
            Chọn vai trò để hệ thống điều hướng tới đúng không gian làm việc được phân quyền.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2.5">
            {ROLES_ORDER.map((role) => {
              const meta = ROLE_META[role];
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleLogin(role)}
                  className="rexcel-card-hover flex w-full cursor-pointer items-start gap-3.5 rounded-xl border border-[#E7DFD2] bg-white p-3.5 text-left"
                >
                  <span
                    className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1B1916]">
                        {meta.label}
                      </span>
                      <span className="rounded-full bg-[#F2ECE2] px-2 py-0.5 text-[11px] font-medium text-[#68635A]">
                        {canAccessDashboard(role)
                          ? "Dashboard + AI Agent"
                          : role === "admin"
                          ? "Quản trị RBAC"
                          : "Matching + Nhóm nghiên cứu"}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#68635A]">
                      {meta.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentRole,
    currentUser,
    isLoggedOut,
    projects,
    users,
    internationalProfessors,
    switchRole,
    logout,
    toastMessage,
    clearToast,
  } = useRexcel();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingApprovalsCount = useMemo(() => {
    const newSubmissions = projects.filter(
      (p) => p.status === "Submitted" || p.status === "Under Review"
    ).length;
    const pendingClosures = projects.filter(
      (p) => p.closureSubmission?.status === "pending_review"
    ).length;
    return newSubmissions + pendingClosures;
  }, [projects]);

  const atRiskCount = useMemo(() => {
    return projects.filter(
      (p) =>
        p.status === "In Progress" &&
        (p.milestones.some((m) => m.status === "overdue") ||
          p.missingProgressReport ||
          p.deliverables.some((d) => d.isKey && d.status === "at_risk"))
    ).length;
  }, [projects]);

  const seekingCount = useMemo(() => {
    return users.filter(
      (u) =>
        u.availabilityStatus === "seeking_team" ||
        u.availabilityStatus === "open_global_collab"
    ).length;
  }, [users]);

  const handleRoleSwitch = (role: Role) => {
    switchRole(role);
    router.push(getDefaultRouteForRole(role));
    setMobileMenuOpen(false);
  };

  const navItems = useMemo(() => {
    const showDash = canAccessDashboard(currentRole);
    const showAi = canAccessAiAgent(currentRole);
    const isResearcher = currentRole === "pi" || currentRole === "member";

    const items = [
      {
        href: "/",
        label: "Portfolio Dashboard",
        icon: LayoutDashboard,
        visible: showDash,
        badge: null as number | null,
        isAi: false,
      },
      {
        href: "/ai-assistant",
        label: "AI Assistant",
        icon: Bot,
        visible: showAi,
        badge: atRiskCount > 0 ? atRiskCount : null,
        isAi: true,
      },
      {
        href: "/workspace",
        label: "Không gian cá nhân",
        icon: Compass,
        visible: isResearcher,
        badge: null as number | null,
        isAi: false,
      },
      {
        href: "/collaboration",
        label: "Matching & Quốc tế",
        icon: Globe2,
        visible: currentRole !== "admin",
        badge: seekingCount + internationalProfessors.length,
        isAi: false,
      },
      {
        href: "/projects",
        label: "Danh sách đề tài",
        icon: FolderKanban,
        visible: true,
        badge: null as number | null,
        isAi: false,
      },
      {
        href: "/approvals",
        label: "Hàng chờ xét duyệt",
        icon: ClipboardCheck,
        visible:
          currentRole === "research_office" || currentRole === "admin",
        badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : null,
        isAi: false,
      },
      {
        href: "/users",
        label: "Quản lý người dùng",
        icon: Users,
        visible: currentRole === "admin",
        badge: null as number | null,
        isAi: false,
      },
    ];
    return items.filter((i) => i.visible);
  }, [
    currentRole,
    atRiskCount,
    seekingCount,
    internationalProfessors.length,
    pendingApprovalsCount,
  ]);

  if (isLoggedOut) {
    return <LoginScreen />;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <div className="flex items-center justify-between px-1.5">
          <Link
            href={getDefaultRouteForRole(currentRole)}
            className="flex items-center gap-2.5"
          >
            <RexcelLogo />
            <div>
              <div className="font-display text-base font-bold leading-none text-[#1B1916]">
                Rexcel
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#68635A]">
                Research Platform · MVP
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Đóng thanh điều hướng"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E7DFD2] text-[#68635A] lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 px-2 text-[11px] font-semibold tracking-wide text-[#68635A]">
          Điều hướng theo vai trò
        </div>

        <nav aria-label="Điều hướng chính" className="mt-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? item.isAi
                      ? "bg-[#F1EDFD] font-semibold text-[#6B4FD8]"
                      : "bg-[#1B1916] font-semibold text-white"
                    : "text-[#68635A] hover:bg-[#F7F4EE] hover:text-[#1B1916]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active
                        ? item.isAi
                          ? "text-[#6B4FD8]"
                          : "text-white"
                        : "text-[#68635A]"
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                {item.badge !== null ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      active
                        ? item.isAi
                          ? "bg-white text-[#6B4FD8]"
                          : "bg-white/20 text-white"
                        : item.isAi
                        ? "bg-[#FDE5CF] text-[#9A4E12]"
                        : "bg-[#F2ECE2] text-[#1B1916]"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* RBAC Clarity Card */}
        <div className="mt-6 rounded-2xl border border-[#E7DFD2] bg-[#F7F4EE] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B1916]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6B4FD8]" aria-hidden="true" />
            Phân quyền góc nhìn (FR-03)
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#68635A]">
            {canAccessDashboard(currentRole)
              ? "Vai trò quản trị cấp trường: mở toàn bộ Portfolio Dashboard và AI Intelligence Agent."
              : currentRole === "admin"
              ? "Quản trị tài khoản, phân quyền RBAC và nhật ký thao tác."
              : "Không gian nghiên cứu: cập nhật trạng thái tìm nhóm, Matching đề tài & kết nối Giáo sư quốc tế."}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-[#E7DFD2] pt-4">
        <div className="flex items-start gap-3 px-1">
          <UserAvatar name={currentUser.name} role={currentRole} size="md" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-[#1B1916]">
              {currentUser.name}
            </div>
            <div className="truncate text-xs text-[#68635A]">
              {currentUser.faculty}
            </div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5 px-1">
          <RoleBadge role={currentRole} />
          {currentRole === "pi" || currentRole === "member" ? (
            <Link href="/workspace">
              <AvailabilityBadge status={currentUser.availabilityStatus} />
            </Link>
          ) : null}
        </div>
        <button
          type="button"
          onClick={logout}
          className="mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E7DFD2] bg-white px-3 py-2 text-xs font-semibold text-[#68635A] transition-colors hover:bg-[#F7F4EE] hover:text-[#1B1916]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Đăng xuất màn hình demo
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F4EE] text-[#1B1916]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[264px] shrink-0 border-r border-[#E7DFD2] bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1B1916]/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-[280px] border-r border-[#E7DFD2] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sleek Topbar with Segmented Role Switcher */}
        <header className="sticky top-0 z-20 border-b border-[#E7DFD2] bg-[#F7F4EE]/92 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Mở menu điều hướng"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#E7DFD2] bg-white text-[#1B1916] lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2">
                <RoleBadge role={currentRole} />
                <span className="hidden text-xs text-[#68635A] xl:inline">
                  {ROLE_META[currentRole].description}
                </span>
              </div>
            </div>

            {/* Segmented Role Switcher (Desktop/Tablet) */}
            <div
              role="group"
              aria-label="Chuyển vai trò demo"
              className="hidden items-center gap-1 rounded-xl border border-[#E7DFD2] bg-white p-1 md:flex"
            >
              {ROLES_ORDER.map((r) => {
                const meta = ROLE_META[r];
                const active = currentRole === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleSwitch(r)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#1B1916] font-semibold text-white"
                        : "text-[#68635A] hover:bg-[#F7F4EE] hover:text-[#1B1916]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: active ? "#FFFFFF" : meta.color,
                      }}
                      aria-hidden="true"
                    />
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Compact Select (Mobile) */}
            <div className="md:hidden">
              <label htmlFor="quick-role-select" className="sr-only">
                Chuyển vai trò demo
              </label>
              <select
                id="quick-role-select"
                value={currentRole}
                onChange={(e) => handleRoleSwitch(e.target.value as Role)}
                className="rounded-xl border border-[#E7DFD2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B1916]"
              >
                {ROLES_ORDER.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Live Toast Region */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-50"
      >
        {toastMessage ? (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#B2E1C7] bg-[#1D6B43] px-4 py-3 text-sm font-medium text-white shadow-xl">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Đóng thông báo"
              className="ml-2 cursor-pointer rounded p-0.5 text-white/80 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
