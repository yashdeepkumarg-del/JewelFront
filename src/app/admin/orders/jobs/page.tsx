"use client";

import { useEffect, useState } from "react";
import { ClipboardList, Plus, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  apiFetch,
  formatInr,
  type Branch,
  type Customer,
  type CustomRepairJob,
  type Supplier,
} from "@/lib/api";

const JOB_TYPES: CustomRepairJob["jobType"][] = ["CustomOrder", "Repair", "Resizing", "Polishing"];
const JOB_STATUSES: CustomRepairJob["status"][] = [
  "Received",
  "AssignedToKarigar",
  "InProgress",
  "Ready",
  "Delivered",
  "Cancelled",
];

function statusStyle(status: CustomRepairJob["status"]): string {
  switch (status) {
    case "Ready":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Delivered":
      return "bg-slate-100 text-slate-600 border-slate-200";
    case "InProgress":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "Cancelled":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-gold-50 text-gold-700 border-gold-200";
  }
}

export default function KarigarJobsPage() {
  const [jobs, setJobs] = useState<CustomRepairJob[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [karigars, setKarigars] = useState<Supplier[]>([]);

  const [branchId, setBranchId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [karigarId, setKarigarId] = useState("");
  const [jobType, setJobType] = useState<CustomRepairJob["jobType"]>("CustomOrder");
  const [description, setDescription] = useState("");
  const [estWt, setEstWt] = useState("10.000");
  const [purity, setPurity] = useState("22K");
  const [advance, setAdvance] = useState("0");
  const [dueDate, setDueDate] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadAll = async () => {
    try {
      const [j, b, c, k] = await Promise.all([
        apiFetch<CustomRepairJob[]>("v1/jobs"),
        apiFetch<Branch[]>("v1/branches"),
        apiFetch<Customer[]>("v1/customers"),
        apiFetch<Supplier[]>("v1/suppliers?karigarOnly=true"),
      ]);
      setJobs(j);
      setBranches(b);
      setCustomers(c);
      setKarigars(k);
      if (!branchId && b[0]) setBranchId(b[0].id);
      if (!customerId && c[0]) setCustomerId(c[0].id);
      if (!karigarId && k[0]) setKarigarId(k[0].id);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load jobs.");
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      const created = await apiFetch<CustomRepairJob>("v1/jobs", {
        method: "POST",
        body: JSON.stringify({
          branchId,
          customerId,
          karigarSupplierId: karigarId || null,
          jobType,
          description,
          estimatedWeightGrams: Number(estWt),
          purity,
          advancePaid: Number(advance),
          dueDateUtc: dueDate ? new Date(dueDate).toISOString() : null,
        }),
      });
      setMessage(`Created job card ${created.jobNumber}.`);
      setDescription("");
      setAdvance("0");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create job.");
    }
  };

  const handleStatusChange = async (jobId: string, status: CustomRepairJob["status"]) => {
    setError("");
    try {
      await apiFetch<CustomRepairJob>(`v1/jobs/${jobId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  return (
    <AppShell
      title="Karigar & Repairs"
      subtitle="Custom orders, repairs, resizing, advances, and artisan workshop status."
    >
      {/* Status Summary Strip */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Jobs", val: jobs.length, color: "text-slate-900" },
          { label: "In Workshop", val: jobs.filter((j) => j.status === "InProgress" || j.status === "AssignedToKarigar").length, color: "text-indigo-700" },
          { label: "Ready", val: jobs.filter((j) => j.status === "Ready").length, color: "text-emerald-700" },
          { label: "Advances Held", val: formatInr(jobs.filter((j) => j.status !== "Delivered" && j.status !== "Cancelled").reduce((s, j) => s + j.advancePaid, 0)), color: "text-gold-700" },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{s.label}</div>
            <div className={`mt-1.5 text-2xl font-semibold tabular-nums ${s.color}`}>{s.val}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-stone-200/80 bg-stone-50/50 px-5 py-4">
            <ClipboardList className="h-4 w-4 text-gold-600" />
            <h2 className="text-base font-semibold text-slate-900">Active Job Cards</h2>
          </div>
          {error && <p className="m-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          {message && <p className="m-4 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{message}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Job #</th>
                  <th className="px-4 py-3">Customer / Work</th>
                  <th className="px-4 py-3">Karigar</th>
                  <th className="px-4 py-3 text-right">Est. Wt</th>
                  <th className="px-4 py-3 text-right">Advance</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gold-50/30">
                    <td className="px-5 py-3.5">
                      <div className="font-mono font-semibold text-slate-900">{job.jobNumber}</div>
                      <span className="pill mt-1 bg-gold-50 px-2 py-0 text-[10px] text-gold-700">{job.jobType}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">{job.customerName}</div>
                      <div className="mt-0.5 text-slate-500">{job.description}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{job.karigarName ?? "Unassigned"}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      {job.estimatedWeightGrams.toFixed(3)} g <span className="text-slate-400">({job.purity})</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums">{formatInr(job.advancePaid)}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={job.status}
                        onChange={(e) => void handleStatusChange(job.id, e.target.value as CustomRepairJob["status"])}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-medium focus:outline-none ${statusStyle(job.status)}`}
                      >
                        {JOB_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                {jobs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-400">
                      <Wrench className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                      No job cards created yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={handleCreate} className="card space-y-3.5 p-6">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-gold-600" />
            <h2 className="text-base font-semibold text-slate-900">New Job Card</h2>
          </div>
          <div>
            <label className="label-xs">Customer</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="input-field text-xs" required>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.phone})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="label-xs">Job Type</label>
              <select value={jobType} onChange={(e) => setJobType(e.target.value as CustomRepairJob["jobType"])} className="input-field text-xs">
                {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label-xs">Karigar</label>
              <select value={karigarId} onChange={(e) => setKarigarId(e.target.value)} className="input-field text-xs">
                <option value="">Unassigned</option>
                {karigars.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label-xs">Work Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="e.g. Resize bridal ring from 14 to 16, polish clasp..." className="input-field text-xs" required />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="label-xs">Est. Wt (g)</label>
              <input type="number" step="0.001" value={estWt} onChange={(e) => setEstWt(e.target.value)} className="input-field px-2.5 text-xs tabular-nums" />
            </div>
            <div>
              <label className="label-xs">Purity</label>
              <input value={purity} onChange={(e) => setPurity(e.target.value)} className="input-field px-2.5 text-xs" />
            </div>
            <div>
              <label className="label-xs">Advance ₹</label>
              <input type="number" step="0.01" value={advance} onChange={(e) => setAdvance(e.target.value)} className="input-field px-2.5 text-xs tabular-nums" />
            </div>
          </div>
          <div>
            <label className="label-xs">Due Date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="input-field text-xs" />
          </div>
          <button type="submit" disabled={!branchId || !customerId} className="btn-primary w-full py-2.5">
            Create Job Card
          </button>
        </form>
      </div>
    </AppShell>
  );
}
