"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  NotebookPen,
  Wallet,
  BookOpen,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
  History,
  HelpCircle,
} from "lucide-react";
import { PengurusRoleProvider } from "./PengurusRoleContext";
import type { PengurusRole } from "@/lib/permissions";

interface Props {
  role: string;
  username: string;
  rtLabel: string;
  pendingSurat: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  badge?: boolean;
  allowedRoles?: PengurusRole[];
}> = [
  { href: "/pengurus", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/pengurus/warga", label: "Data Warga & KK", icon: Users },
  { href: "/pengurus/surat", label: "Layanan Surat", icon: FileText, badge: true },
  { href: "/pengurus/notulen", label: "Notulen & Kegiatan", icon: NotebookPen },
  { href: "/pengurus/keuangan", label: "Kas & Iuran", icon: Wallet },
  {
    href: "/pengurus/buku-saku",
    label: "Buku Saku Sekretaris",
    icon: BookOpen,
    allowedRoles: ["Sekretaris"],
  },
  {
    href: "/pengurus/petunjuk",
    label: "Petunjuk Penggunaan",
    icon: HelpCircle,
    allowedRoles: ["Ketua", "Bendahara"],
  },
  {
    href: "/pengurus/log",
    label: "Log Aktivitas",
    icon: History,
    allowedRoles: ["Sekretaris"],
  },
  { href: "/pengurus/pengaturan", label: "Pengaturan RT", icon: Settings },
];

export default function PengurusShell({
  role,
  username,
  rtLabel,
  pendingSurat,
  children,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  function getRoleTag(href: string): { text: string; cls: string } | null {
    if (role === "Bendahara") {
      if (href === "/pengurus/keuangan")
        return { text: "Utama", cls: "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40" };
      if (href === "/pengurus/warga" || href === "/pengurus/surat")
        return { text: "Lihat", cls: "bg-slate-700 text-slate-300" };
    }
    if (role === "Ketua") {
      if (href === "/pengurus/surat")
        return { text: "Backup", cls: "bg-sky-500/25 text-sky-200 border border-sky-400/40" };
      if (href === "/pengurus/keuangan")
        return { text: "Lihat", cls: "bg-slate-700 text-slate-300" };
    }
    if (role === "Sekretaris") {
      if (href === "/pengurus/keuangan")
        return { text: "Lihat", cls: "bg-slate-700 text-slate-300" };
      if (href === "/pengurus/log")
        return { text: "Khusus", cls: "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40" };
    }
    return null;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-extrabold leading-tight">SiRT Admin</div>
            <div className="text-xs text-emerald-300">{rtLabel}</div>
          </div>
        </div>
        <div className="mt-3 rounded-lg bg-slate-800 px-3 py-2 text-xs">
          <span className="text-slate-400">Login sebagai:</span>{" "}
          <strong className="text-white">
            {role} ({username})
          </strong>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.filter(
          (item) => !item.allowedRoles || item.allowedRoles.includes(role as PengurusRole)
        ).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          const roleTag = getRoleTag(item.href);
          const showPendingBadge =
            item.badge && pendingSurat > 0 && (role === "Sekretaris" || role === "Ketua");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-emerald-600 text-white shadow"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              <span className="flex items-center gap-1.5">
                {roleTag && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? "bg-white/20 text-white" : roleTag.cls
                    }`}
                  >
                    {roleTag.text}
                  </span>
                )}
                {showPendingBadge && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-extrabold text-slate-950">
                    {pendingSurat}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-slate-800 p-3">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Lihat Portal Warga
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="group flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600/90 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-950/50 hover:ring-2 hover:ring-rose-300/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 active:translate-y-0 active:scale-[0.97] active:bg-rose-700 disabled:cursor-wait disabled:opacity-70"
        >
          <LogOut className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <PengurusRoleProvider role={role as PengurusRole}>
      <div className="flex min-h-screen bg-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Tutup menu"
            className="flex-1 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <span className="text-sm font-extrabold text-slate-900">
            SiRT — {rtLabel}
          </span>
          <Link
            href="/"
            className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800"
          >
            Portal
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
    </PengurusRoleProvider>
  );
}
