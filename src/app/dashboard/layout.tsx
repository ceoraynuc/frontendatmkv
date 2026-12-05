"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Download,
  FileQuestion,
  FileUp,
  GraduationCap,
  Home,
  Megaphone,
  Menu,
  MessageCircleQuestion,
  Moon,
  ScrollText,
  Settings,
  Sun,
  Users,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "@/app/provider";
import { UserMenu } from "@/app/components/UserMenu";
import { NotificationBell } from "@/app/components/NotificationBell";
import { RequireAuth, useAuth } from "@/lib/auth";
import type { Role } from "@/lib/api/types";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const NAV: Record<Role, NavItem[]> = {
  student: [
    { label: "Dashboard", href: "/dashboard/student", icon: Home },
    { label: "Subjects", href: "/dashboard/student/subjects", icon: BookOpen },
    { label: "Quizzes", href: "/dashboard/student/quizzes", icon: FileQuestion },
    { label: "Downloads", href: "/dashboard/student/downloads", icon: Download },
    { label: "Progress", href: "/dashboard/student/progress", icon: BarChart3 },
    { label: "Questions", href: "/dashboard/student/questions", icon: MessageCircleQuestion },
  ],
  volunteer: [
    { label: "Dashboard", href: "/dashboard/volunteer", icon: Home },
    { label: "Uploads", href: "/dashboard/volunteer/uploads", icon: FileUp },
    { label: "Videos", href: "/dashboard/volunteer/videos", icon: Video },
    { label: "Quizzes", href: "/dashboard/volunteer/quizzes", icon: FileQuestion },
    { label: "Students", href: "/dashboard/volunteer/students", icon: GraduationCap },
    { label: "Questions", href: "/dashboard/volunteer/questions", icon: MessageCircleQuestion },
  ],
  admin: [
    { label: "Dashboard", href: "/dashboard/admin", icon: Home },
    { label: "Users", href: "/dashboard/admin/users", icon: Users },
    { label: "Subjects", href: "/dashboard/admin/subjects", icon: BookOpen },
    { label: "Content", href: "/dashboard/admin/content", icon: ClipboardCheck },
    { label: "Announcements", href: "/dashboard/admin/announcements", icon: Megaphone },
    { label: "Settings", href: "/dashboard/admin/settings", icon: Settings },
    { label: "Audit log", href: "/dashboard/admin/audit-logs", icon: ScrollText },
  ],
};

/** Role home pages only match exactly; other items match their sub-pages too. */
const HOMES = ["/dashboard/student", "/dashboard/volunteer", "/dashboard/admin"];

function NavLinks({ items, pathname, onNavigate }: { items: NavItem[]; pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {items.map((item) => {
        const Icon = item.icon;
        const active = HOMES.includes(item.href)
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 transition ${
              active
                ? "bg-primary-50 font-semibold text-primary-700 dark:bg-white/[0.08] dark:text-primary-350"
                : "text-gray-700 hover:bg-primary-50 hover:text-primary-700 dark:text-gray-300 dark:hover:bg-white/[0.05] dark:hover:text-primary-350"
            }`}
          >
            <Icon size={18} aria-hidden="true" />
            <span className="text-sm font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  // The drawer closes automatically when the route changes.
  const sidebarOpen = drawerPath === pathname;
  const closeDrawer = () => setDrawerPath(null);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerPath(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  const items = user ? NAV[user.role] : [];

  return (
    <div className="flex min-h-screen bg-white dark:bg-[#0d1117]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-primary-700 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      {/* Sidebar — desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#161b22] md:flex">
        <Link href="/dashboard" className="mb-6 flex items-center px-2" aria-label="MK Volunteers home">
          <Image src="/Mkv_Logo.png" alt="MK Volunteers" width={150} height={120} className="h-auto w-36 rounded-md" priority />
        </Link>
        <NavLinks items={items} pathname={pathname} />
      </aside>

      {/* Sidebar — mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={closeDrawer} aria-hidden="true" />
          <aside
            id="mobile-nav"
            className="absolute left-0 top-0 h-full w-64 animate-slide-in-left overflow-y-auto bg-white p-4 shadow-lg dark:bg-[#161b22]"
          >
            <div className="flex items-center justify-between px-2 pb-6 pt-2">
              <Image src="/Mkv_Logo.png" alt="MK Volunteers" width={150} height={120} className="h-auto w-32 rounded-md" />
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close menu"
                className="rounded-lg p-1 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <NavLinks items={items} pathname={pathname} onNavigate={closeDrawer} />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-white/[0.08] dark:bg-[#161b22] md:px-6">
          <button
            type="button"
            className="rounded-lg p-1 text-gray-600 dark:text-gray-300 md:hidden"
            onClick={() => setDrawerPath(pathname)}
            aria-label="Open menu"
            aria-expanded={sidebarOpen}
            aria-controls="mobile-nav"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-1 text-gray-600 transition hover:text-primary-700 dark:text-gray-300 dark:hover:text-primary-350"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
            </button>
            <NotificationBell />
            <UserMenu />
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 animate-fade-in p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <Shell>{children}</Shell>
    </RequireAuth>
  );
}
