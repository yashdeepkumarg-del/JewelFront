"use client";

import { useEffect, useState } from "react";
import { Coins, Sparkles, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch, formatInr, type MetalRate } from "@/lib/api";

export default function MetalRatesPage() {
  const [rates, setRates] = useState<MetalRate[]>([]);
  const [branchId, setBranchId] = useState("");
  const [metalType, setMetalType] = useState<"Gold" | "Silver" | "Platinum">("Gold");
  const [purity, setPurity] = useState("22K");
  const [ratePerGram, setRatePerGram] = useState("7750");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadRates = async () => {
    try {
      const data = await apiFetch<MetalRate[]>("v1/rates/current");
      setRates(data);
      if (!branchId && data[0]) setBranchId(data[0].branchId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rates.");
    }
  };

  useEffect(() => {
    void loadRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiFetch<MetalRate>("v1/rates", {
        method: "POST",
        body: JSON.stringify({
          branchId,
          metalType,
          purity,
          ratePerGram: Number(ratePerGram),
        }),
      });
      setMessage(`Published ${metalType} ${purity} rate at ${formatInr(Number(ratePerGram))}/g.`);
      await loadRates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  return (
    <AppShell
      title="Live Metal Rate Master"
      subtitle="Daily gold, silver, and platinum rates driving dynamic valuation and POS billing."
    >
      {/* Visual Live Rate Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rates.map((r) => {
          const isGold = r.metalType === "Gold";
          const isSilver = r.metalType === "Silver";
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setMetalType(r.metalType);
                setPurity(r.purity);
                setRatePerGram(String(r.ratePerGram));
              }}
              className={`card group p-5 text-left transition hover:-translate-y-0.5 hover:shadow-elevated ${
                isGold ? "hover:border-gold-300" : isSilver ? "hover:border-slate-300" : "hover:border-indigo-300"
              }`}
            >
              <div className="flex items-start justify-between">
                <span className={`pill ${
                  isGold ? "bg-gold-100 text-gold-700" : isSilver ? "bg-slate-100 text-slate-700" : "bg-indigo-50 text-indigo-700"
                }`}>
                  {r.metalType} · {r.purity}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  isGold ? "bg-gold-50 text-gold-600" : isSilver ? "bg-slate-100 text-slate-600" : "bg-indigo-50 text-indigo-600"
                }`}>
                  {isGold ? <Coins className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                </div>
              </div>
              <div className="mt-4 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
                {formatInr(r.ratePerGram)}
                <span className="ml-1 text-sm font-normal text-slate-400">/ g</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{r.branchName}</span>
                <span>{new Date(r.effectiveFromUtc).toLocaleDateString()}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-stone-200/80 bg-stone-50/50 px-5 py-4">
            <TrendingUp className="h-4 w-4 text-gold-600" />
            <h2 className="text-base font-semibold text-slate-900">Active Rate Board</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Showroom</th>
                  <th className="px-4 py-3">Metal</th>
                  <th className="px-4 py-3">Purity</th>
                  <th className="px-4 py-3 text-right">Rate / g</th>
                  <th className="px-5 py-3 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rates.map((r) => (
                  <tr key={r.id} className="hover:bg-gold-50/30">
                    <td className="px-5 py-3.5 text-slate-700">{r.branchName}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">{r.metalType}</td>
                    <td className="px-4 py-3.5">
                      <span className="pill bg-gold-50 text-gold-700 ring-1 ring-gold-200/70">{r.purity}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums">{formatInr(r.ratePerGram)}</td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500">{new Date(r.effectiveFromUtc).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={handleUpdate} className="card space-y-4 p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Publish New Rate</h2>
            <p className="text-xs text-slate-500">Click any rate card above to quick-fill.</p>
          </div>
          <div>
            <label className="label-xs">Metal Type</label>
            <select value={metalType} onChange={(e) => setMetalType(e.target.value as "Gold" | "Silver" | "Platinum")} className="input-field">
              <option value="Gold">Gold</option>
              <option value="Silver">Silver</option>
              <option value="Platinum">Platinum</option>
            </select>
          </div>
          <div>
            <label className="label-xs">Purity</label>
            <input value={purity} onChange={(e) => setPurity(e.target.value)} placeholder="22K, 24K, 18K, 925..." className="input-field" required />
          </div>
          <div>
            <label className="label-xs">Rate per Gram (INR)</label>
            <input type="number" step="0.01" value={ratePerGram} onChange={(e) => setRatePerGram(e.target.value)} className="input-field tabular-nums font-semibold" required />
          </div>
          {message && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{message}</p>}
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <button type="submit" disabled={!branchId} className="btn-primary w-full py-2.5">
            Update Live Rate
          </button>
        </form>
      </div>
    </AppShell>
  );
}
