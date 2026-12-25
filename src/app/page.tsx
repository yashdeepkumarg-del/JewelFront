"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Coins,
  Gem,
  Radio,
  Receipt,
  Scale,
  ShieldCheck,
  TrendingUp,
  Vault,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch, formatInr, type JewelPiece, type MetalRate, type StorageLocation } from "@/lib/api";

const QUICK_ACTIONS = [
  { href: "/admin/pos/billing", label: "POS Billing", desc: "Counter RFID pad & checkout", icon: Receipt, accent: "bg-gold-50 text-gold-700 ring-gold-200" },
  { href: "/admin/catalog/pieces", label: "Map Pre-Encoded Tag", desc: "Bind EPC/TID to ornament", icon: Gem, accent: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  { href: "/admin/rfid/console", label: "RFID Audit Console", desc: "Sweep trays & resolve alerts", icon: Radio, accent: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  { href: "/admin/orders/jobs", label: "Karigar & Repairs", desc: "Track custom job cards", icon: Wrench, accent: "bg-amber-50 text-amber-700 ring-amber-200" },
];

export default function DashboardPage() {
  const [rates, setRates] = useState<MetalRate[]>([]);
  const [pieces, setPieces] = useState<JewelPiece[]>([]);
  const [locations, setLocations] = useState<StorageLocation[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch<MetalRate[]>("v1/rates/current"),
      apiFetch<JewelPiece[]>("v1/pieces"),
      apiFetch<StorageLocation[]>("v1/storage-locations"),
    ])
      .then(([r, p, l]) => {
        setRates(r);
        setPieces(p);
        setLocations(l);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Connect to API to load live metrics."));
  }, []);

  const activePieces = pieces.filter((p) => p.status !== "Sold");
  const inShowcase = pieces.filter((p) => p.status === "InShowcase").length;
  const inVault = pieces.filter((p) => p.status === "InVault").length;
  const totalNetWt = activePieces.reduce((sum, p) => sum + p.netWeightGrams, 0);
  const totalEstValue = activePieces.reduce((sum, p) => sum + (p.estimatedPrice?.lineTotal ?? 0), 0);
  const maxLocationCount = Math.max(1, ...locations.map((l) => l.pieceCount));

  return (
    <AppShell
      title="Executive Overview"
      subtitle="Live showroom valuation, serialized UHF RFID stock, and vault custody metrics."
      actions={
        <Link href="/admin/pos/billing" className="btn-primary">
          <Receipt className="h-4 w-4" />
          Open POS
        </Link>
      }
    >
      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
          <span>{error}</span>
          <Link href="/login" className="inline-flex items-center gap-1 font-semibold underline">
            Sign in <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Hero Rate Ticker Banner */}
      <div className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-obsidian-900 via-obsidian-800 to-[#1E2433] p-6 text-white shadow-elevated">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-500/10 px-3 py-1 text-[11px] font-medium text-gold-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Flagship Showroom · Live Rates
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">
              Estimated Stock Value:{" "}
              <span className="tabular-nums text-gold-300">{formatInr(totalEstValue)}</span>
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Calculated across {activePieces.length} active serialized ornaments using today&apos;s metal rates + 3% GST.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {rates.slice(0, 4).map((r) => (
              <div key={r.id} className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 backdrop-blur-sm">
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {r.metalType} {r.purity}
                </div>
                <div className="mt-1 text-sm font-semibold tabular-nums text-white">
                  {formatInr(r.ratePerGram)}
                  <span className="text-[10px] font-normal text-slate-400">/g</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active Tagged Pieces"
          value={String(activePieces.length)}
          meta={`${inShowcase} showcase · ${inVault} vault`}
          icon={Gem}
          tint="bg-gold-50 text-gold-700"
        />
        <KpiCard
          label="Active Net Weight"
          value={`${totalNetWt.toFixed(3)} g`}
          meta="Fine ornament weight (excl. sold)"
          icon={Scale}
          tint="bg-emerald-50 text-emerald-700"
        />
        <KpiCard
          label="Vaults & Trays"
          value={String(locations.length)}
          meta="Custody-tracked storage zones"
          icon={Vault}
          tint="bg-indigo-50 text-indigo-700"
        />
        <KpiCard
          label="Total Registry"
          value={String(pieces.length)}
          meta={`${pieces.filter((p) => p.status === "Sold").length} sold (tags retired)`}
          icon={ShieldCheck}
          tint="bg-slate-100 text-slate-700"
        />
      </div>

      {/* Quick Launch Actions */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK_ACTIONS.map(({ href, label, desc, icon: Icon, accent }) => (
          <Link
            key={href}
            href={href}
            className="card group flex items-center justify-between p-4 transition hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-elevated"
          >
            <div className="flex items-center gap-3.5">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${accent}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">{label}</div>
                <div className="text-xs text-slate-500">{desc}</div>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-gold-600" />
          </Link>
        ))}
      </div>

      {/* Lower Split Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-50 text-gold-700">
                <Coins className="h-4 w-4" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">Active Metal Rates</h3>
            </div>
            <Link href="/admin/rates/metal-rates" className="text-xs font-medium text-gold-700 hover:underline">
              Manage rates →
            </Link>
          </div>
          <div className="divide-y divide-stone-100">
            {rates.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <span className={`pill ${
                    r.metalType === "Gold"
                      ? "bg-gold-100 text-gold-700"
                      : r.metalType === "Silver"
                      ? "bg-slate-100 text-slate-700"
                      : "bg-indigo-50 text-indigo-700"
                  }`}>
                    {r.purity}
                  </span>
                  <span className="font-medium text-slate-800">{r.metalType}</span>
                </div>
                <div className="text-right">
                  <span className="font-semibold tabular-nums text-slate-900">{formatInr(r.ratePerGram)}</span>
                  <span className="ml-1 text-xs text-slate-400">/ g</span>
                </div>
              </div>
            ))}
            {rates.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No rates loaded yet.</p>}
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <TrendingUp className="h-4 w-4" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">Tray &amp; Vault Distribution</h3>
            </div>
            <Link href="/admin/rfid/console" className="text-xs font-medium text-gold-700 hover:underline">
              Open console →
            </Link>
          </div>
          <div className="space-y-4">
            {locations.map((loc) => {
              const pct = Math.round((loc.pieceCount / maxLocationCount) * 100);
              return (
                <div key={loc.id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <div>
                      <span className="font-mono text-xs font-semibold text-slate-900">{loc.code}</span>
                      <span className="ml-2 text-slate-600">{loc.name}</span>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-slate-700">{loc.pieceCount} pcs</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        loc.type === "Vault" ? "bg-indigo-500" : loc.type === "Tray" ? "bg-gold-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.max(loc.pieceCount > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {locations.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No locations loaded yet.</p>}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function KpiCard({
  label,
  value,
  meta,
  icon: Icon,
  tint,
}: {
  label: string;
  value: string;
  meta: string;
  icon: React.ComponentType<{ className?: string }>;
  tint: string;
}) {
  return (
    <div className="card p-5 transition hover:border-stone-300">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-500">{meta}</div>
    </div>
  );
}
