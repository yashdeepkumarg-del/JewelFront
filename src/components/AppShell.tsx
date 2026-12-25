"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronRight,
  Gem,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Receipt,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";
import { apiFetch, clearSession, formatInr, getStoredUser, getToken, type AuthUser, type MetalRate } from "@/lib/api";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/rates/metal-rates", label: "Metal Rates", icon: TrendingUp },
      { href: "/admin/catalog/pieces", label: "Serialized Pieces", icon: Gem },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/pos/billing", label: "POS Billing", icon: Receipt },
      { href: "/admin/orders/jobs", label: "Karigar & Repairs", icon: Wrench },
    ],
  },
  {
    label: "RFID Hardware",
    items: [{ href: "/admin/rfid/console", label: "RFID Pad & Audits", icon: Radio }],
  },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [gold22k, setGold22k] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setUser(getStoredUser());
    setAuthChecked(true);
    apiFetch<MetalRate[]>("v1/rates/current")
      .then((rates) => {
        const g22 = rates.find((r) => r.metalType === "Gold" && r.purity === "22K");
        if (g22) setGold22k(g22.ratePerGram);
      })
      .catch(() => {});
  }, [router]);

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-gold-500" />
          Redirecting to sign in...
        </div>
      </div>
    );
  }

  const handleSignOut = () => {
    clearSession();
    router.push("/login");
  };

  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "JF";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-obsidian-900 text-slate-300">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 via-gold-500 to-gold-700 text-obsidian-900 shadow-gold">
            <Gem className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-semibold tracking-tight text-white">JewelFront</div>
            <div className="text-[11px] font-medium uppercase tracking-widest text-gold-300/80">
              RFID ERP · POS
            </div>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              {group.label}
            </div>
            <div className="space-y-1">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active =
                  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-gradient-to-r from-gold-500/20 to-gold-500/5 text-white ring-1 ring-inset ring-gold-400/30"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gold-400" />
                    )}
                    <Icon
                      className={`h-4 w-4 transition ${
                        active ? "text-gold-300" : "text-slate-500 group-hover:text-slate-300"
                      }`}
                    />
                    <span className="flex-1">{label}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 text-gold-300/70" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        {user ? (
          <div className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-xs font-bold text-obsidian-900">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white">{user.fullName}</div>
                <div className="truncate text-[11px] font-medium text-gold-300">{user.role}</div>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        ) : (
          <Link href="/login" className="btn-primary w-full text-xs">
            Sign in to Portal
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div className="w-64 shrink-0 shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-obsidian-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/85 px-4 py-4 backdrop-blur-md lg:px-8 print:hidden">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-stone-200 p-2 text-slate-700 hover:bg-stone-50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 lg:text-2xl">
                  {title}
                </h1>
                {subtitle && <p className="text-xs text-slate-500 lg:text-sm">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {gold22k !== null && (
                <Link
                  href="/admin/rates/metal-rates"
                  className="hidden items-center gap-2 rounded-full border border-gold-200 bg-gold-50 px-3.5 py-1.5 text-xs font-medium text-gold-700 transition hover:bg-gold-100 sm:inline-flex"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
                  <span>22K Gold</span>
                  <span className="font-semibold tabular-nums text-obsidian-900">
                    {formatInr(gold22k)}/g
                  </span>
                </Link>
              )}
              {actions}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-8 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
