"use client";

import { useEffect, useState } from "react";
import { Check, Copy, History, Plus, RefreshCw, ScanLine, Search, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  apiFetch,
  formatInr,
  type Branch,
  type CheckEpcResponse,
  type CustodyLog,
  type JewelDesign,
  type JewelPiece,
  type StorageLocation,
} from "@/lib/api";
import { attachHidRfidListener } from "@/lib/rfid/hidListener";

function generateMockEpc(): string {
  const suffix = Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .toUpperCase()
    .padStart(6, "0");
  return `E2801170000002026A${suffix}`;
}

const STATUS_FILTERS = ["All", "InShowcase", "InVault", "OnApproval", "Sold"] as const;

export default function SerializedPiecesPage() {
  const [pieces, setPieces] = useState<JewelPiece[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [designs, setDesigns] = useState<JewelDesign[]>([]);
  const [locations, setLocations] = useState<StorageLocation[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [copiedEpc, setCopiedEpc] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  // Map Pre-Encoded Tag modal state
  const [showMapModal, setShowMapModal] = useState(false);
  const [epc, setEpc] = useState("");
  const [tid, setTid] = useState("");
  const [tagCode, setTagCode] = useState("");
  const [huidCode, setHuidCode] = useState("");
  const [branchId, setBranchId] = useState("");
  const [designId, setDesignId] = useState("");
  const [storageLocationId, setStorageLocationId] = useState("");
  const [metalType, setMetalType] = useState<"Gold" | "Silver" | "Platinum">("Gold");
  const [purity, setPurity] = useState("22K");
  const [grossWt, setGrossWt] = useState("10.000");
  const [stoneWt, setStoneWt] = useState("0.000");
  const [makingType, setMakingType] = useState<"Percent" | "PerGram" | "Flat">("Percent");
  const [makingValue, setMakingValue] = useState("12");
  const [stoneCost, setStoneCost] = useState("0");
  const [epcCheck, setEpcCheck] = useState<CheckEpcResponse | null>(null);
  const [modalError, setModalError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Re-Tag modal state
  const [retagPiece, setRetagPiece] = useState<JewelPiece | null>(null);
  const [newEpc, setNewEpc] = useState("");
  const [newTid, setNewTid] = useState("");
  const [retagReason, setRetagReason] = useState("Damaged loop tag");
  const [retagCheck, setRetagCheck] = useState<CheckEpcResponse | null>(null);
  const [retagError, setRetagError] = useState("");

  // Custody modal state
  const [custodyPiece, setCustodyPiece] = useState<JewelPiece | null>(null);
  const [custodyLogs, setCustodyLogs] = useState<CustodyLog[]>([]);

  const loadPieces = async (term = "") => {
    try {
      const qs = term.trim() ? `?search=${encodeURIComponent(term.trim())}` : "";
      const data = await apiFetch<JewelPiece[]>(`v1/pieces${qs}`);
      setPieces(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pieces.");
    }
  };

  const loadLookups = async () => {
    try {
      const [b, d, l] = await Promise.all([
        apiFetch<Branch[]>("v1/branches"),
        apiFetch<JewelDesign[]>("v1/catalog/designs"),
        apiFetch<StorageLocation[]>("v1/storage-locations"),
      ]);
      setBranches(b);
      setDesigns(d);
      setLocations(l);
      if (!branchId && b[0]) setBranchId(b[0].id);
      if (!designId && d[0]) {
        setDesignId(d[0].id);
        setMetalType(d[0].metalType);
        setPurity(d[0].defaultPurity);
      }
      if (!storageLocationId && l[0]) setStorageLocationId(l[0].id);
    } catch {
      // handled by main banner
    }
  };

  useEffect(() => {
    void loadPieces();
    void loadLookups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!showMapModal && !retagPiece) return;
    return attachHidRfidListener((read) => {
      if (retagPiece) {
        setNewEpc(read.epc);
        void verifyEpc(read.epc, "retag");
      } else {
        setEpc(read.epc);
        void verifyEpc(read.epc, "map");
      }
    });
  }, [showMapModal, retagPiece]);

  const verifyEpc = async (value: string, target: "map" | "retag") => {
    const cleaned = value.trim().toUpperCase();
    if (!cleaned) return;
    try {
      const res = await apiFetch<CheckEpcResponse>(
        `v1/pieces/check-epc/${encodeURIComponent(cleaned)}`
      );
      if (target === "map") setEpcCheck(res);
      else setRetagCheck(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to verify EPC.";
      if (target === "map") setModalError(msg);
      else setRetagError(msg);
    }
  };

  const handleMapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    setSubmitting(true);
    try {
      const selectedLoc = locations.find((l) => l.id === storageLocationId);
      const initialStatus = selectedLoc?.type === "Vault" ? "InVault" : "InShowcase";

      const created = await apiFetch<JewelPiece>("v1/pieces", {
        method: "POST",
        body: JSON.stringify({
          designId,
          branchId,
          storageLocationId,
          tagCode: tagCode.trim().toUpperCase(),
          rfidEpc: epc.trim().toUpperCase(),
          rfidTid: tid.trim() || null,
          huidCode: huidCode.trim() || null,
          metalType,
          purity: purity.trim().toUpperCase(),
          grossWeightGrams: Number(grossWt),
          stoneWeightGrams: Number(stoneWt),
          makingChargeType: makingType,
          makingChargeValue: Number(makingValue),
          stoneValuation: Number(stoneCost),
          status: initialStatus,
        }),
      });
      setShowMapModal(false);
      setBanner(`Mapped pre-encoded EPC ${created.rfidEpc} to ${created.tagCode} (${created.designName}).`);
      setEpc("");
      setTid("");
      setTagCode("");
      setHuidCode("");
      setEpcCheck(null);
      await loadPieces(search);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to map tag.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!retagPiece) return;
    setRetagError("");
    setSubmitting(true);
    try {
      const updated = await apiFetch<JewelPiece>(`v1/pieces/${retagPiece.id}/retag`, {
        method: "POST",
        body: JSON.stringify({
          newRfidEpc: newEpc.trim().toUpperCase(),
          newRfidTid: newTid.trim() || null,
          deviceId: "WEB-CATALOG",
          reason: retagReason,
        }),
      });
      setBanner(`Re-tagged ${updated.tagCode} to EPC ${updated.rfidEpc}.`);
      setRetagPiece(null);
      setNewEpc("");
      setNewTid("");
      setRetagCheck(null);
      await loadPieces(search);
    } catch (err) {
      setRetagError(err instanceof Error ? err.message : "Re-tag failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const openCustody = async (piece: JewelPiece) => {
    setCustodyPiece(piece);
    setCustodyLogs([]);
    try {
      const logs = await apiFetch<CustodyLog[]>(`v1/pieces/${piece.id}/custody`);
      setCustodyLogs(logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load custody logs.");
    }
  };

  const copyEpc = (value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedEpc(value);
    setTimeout(() => setCopiedEpc(null), 1500);
  };

  const visiblePieces = statusFilter === "All" ? pieces : pieces.filter((p) => p.status === statusFilter);
  const netWtPreview = Math.max(0, Number(grossWt || 0) - Number(stoneWt || 0));

  return (
    <AppShell
      title="Serialized Ornament Pieces"
      subtitle="Map pre-encoded UHF RFID tags (EPC/TID) directly to serialized ornaments."
      actions={
        <button
          onClick={() => {
            setModalError("");
            setEpcCheck(null);
            setShowMapModal(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Map Pre-Encoded Tag
        </button>
      }
    >
      {banner && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {banner}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="card overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200/80 bg-stone-50/50 p-4">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void loadPieces(search)}
                placeholder="Search Tag, EPC, HUID, or Design..."
                className="input-field pl-9"
              />
            </div>
            <button onClick={() => void loadPieces(search)} className="btn-dark">
              Search
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-200 bg-white p-1">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  statusFilter === s
                    ? "bg-obsidian-800 text-white shadow-sm"
                    : "text-slate-600 hover:bg-stone-100"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200/80 bg-stone-50/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Tag / Design</th>
                <th className="px-4 py-3">RFID EPC</th>
                <th className="px-4 py-3">HUID</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-right">Net Wt</th>
                <th className="px-4 py-3 text-right">Est. Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visiblePieces.map((p) => (
                <tr key={p.id} className="transition hover:bg-gold-50/30">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-xs font-bold text-gold-700 ring-1 ring-gold-200/80">
                        {p.purity}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{p.designName}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-700">{p.tagCode}</span>
                          <span>·</span>
                          <span>{p.categoryName}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={() => copyEpc(p.rfidEpc)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-[11px] text-slate-700 transition hover:bg-stone-200"
                      title="Copy EPC"
                    >
                      <span>{p.rfidEpc.slice(0, 10)}…{p.rfidEpc.slice(-6)}</span>
                      {copiedEpc === p.rfidEpc ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-400" />
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-700">{p.huidCode ?? "—"}</td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                      {p.locationCode}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-medium tabular-nums text-slate-800">
                    {p.netWeightGrams.toFixed(3)} g
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                    {p.estimatedPrice ? formatInr(p.estimatedPrice.lineTotal) : "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`pill ${
                      p.status === "InShowcase"
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
                        : p.status === "Sold"
                        ? "bg-slate-100 text-slate-500 ring-1 ring-slate-200"
                        : p.status === "OnApproval"
                        ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70"
                        : "bg-gold-50 text-gold-700 ring-1 ring-gold-200/70"
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        p.status === "InShowcase"
                          ? "bg-emerald-500"
                          : p.status === "Sold"
                          ? "bg-slate-400"
                          : p.status === "OnApproval"
                          ? "bg-indigo-500"
                          : "bg-gold-500"
                      }`} />
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <button
                      onClick={() => void openCustody(p)}
                      className="mr-2 inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-stone-50"
                    >
                      <History className="h-3.5 w-3.5" />
                      Log
                    </button>
                    {p.status !== "Sold" && (
                      <button
                        onClick={() => {
                          setRetagPiece(p);
                          setNewEpc("");
                          setNewTid("");
                          setRetagCheck(null);
                          setRetagError("");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-gold-200 bg-gold-50 px-2.5 py-1.5 text-xs font-medium text-gold-700 transition hover:bg-gold-100"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Re-Tag
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {visiblePieces.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-400">
                    No matching ornaments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scan-to-Map Pre-Encoded Tag Modal */}
      {showMapModal && (
        <div className="modal-backdrop">
          <div className="card max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6 shadow-elevated">
            <div className="mb-5 flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Map Pre-Encoded RFID Tag</h2>
                <p className="text-xs text-slate-500">
                  Scan an existing UHF tag with a USB HID reader or simulate/type its EPC.
                </p>
              </div>
              <button onClick={() => setShowMapModal(false)} className="rounded-xl p-1.5 hover:bg-stone-100">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleMapSubmit} className="space-y-4">
              <div className="rounded-2xl border border-gold-200 bg-gold-50/60 p-4">
                <label className="label-xs text-gold-700">Pre-Encoded RFID EPC *</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={epc}
                    onChange={(e) => {
                      setEpc(e.target.value.toUpperCase());
                      setEpcCheck(null);
                    }}
                    placeholder="e.g. E2801170000002026A123456"
                    className="input-field flex-1 font-mono text-xs"
                    required
                  />
                  <button type="button" onClick={() => void verifyEpc(epc, "map")} className="btn-outline text-xs">
                    Check EPC
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mock = generateMockEpc();
                      setEpc(mock);
                      void verifyEpc(mock, "map");
                    }}
                    className="btn-dark text-xs"
                  >
                    <ScanLine className="h-3.5 w-3.5" />
                    Simulate Scan
                  </button>
                </div>
                {epcCheck && (
                  <p className={`mt-2 text-xs font-medium ${epcCheck.isAvailable ? "text-emerald-700" : "text-red-700"}`}>
                    {epcCheck.isAvailable
                      ? `✓ EPC ${epcCheck.rfidEpc} is unassigned and ready to map.`
                      : `✕ Already mapped to ${epcCheck.assignedTagCode} (${epcCheck.assignedDesignName}, ${epcCheck.locationCode}, ${epcCheck.status}).`}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-xs">Tag Code / Serial *</label>
                  <input value={tagCode} onChange={(e) => setTagCode(e.target.value)} placeholder="JF-G-0013" className="input-field font-mono text-xs" required />
                </div>
                <div>
                  <label className="label-xs">TID (Optional)</label>
                  <input value={tid} onChange={(e) => setTid(e.target.value)} placeholder="E2003412..." className="input-field font-mono text-xs" />
                </div>
                <div>
                  <label className="label-xs">BIS HUID (Optional)</label>
                  <input value={huidCode} onChange={(e) => setHuidCode(e.target.value)} placeholder="AB12CD" maxLength={16} className="input-field font-mono text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-xs">Showroom *</label>
                  <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field text-xs" required>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-xs">Design *</label>
                  <select
                    value={designId}
                    onChange={(e) => {
                      const d = designs.find((x) => x.id === e.target.value);
                      setDesignId(e.target.value);
                      if (d) {
                        setMetalType(d.metalType);
                        setPurity(d.defaultPurity);
                      }
                    }}
                    className="input-field text-xs"
                    required
                  >
                    {designs.map((d) => <option key={d.id} value={d.id}>{d.styleCode} — {d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-xs">Tray / Vault *</label>
                  <select value={storageLocationId} onChange={(e) => setStorageLocationId(e.target.value)} className="input-field text-xs" required>
                    {locations.filter((l) => !branchId || l.branchId === branchId).map((l) => (
                      <option key={l.id} value={l.id}>{l.code} — {l.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-5">
                <div>
                  <label className="label-xs">Metal</label>
                  <select value={metalType} onChange={(e) => setMetalType(e.target.value as "Gold" | "Silver" | "Platinum")} className="input-field text-xs">
                    <option value="Gold">Gold</option>
                    <option value="Silver">Silver</option>
                    <option value="Platinum">Platinum</option>
                  </select>
                </div>
                <div>
                  <label className="label-xs">Purity</label>
                  <input value={purity} onChange={(e) => setPurity(e.target.value)} className="input-field text-xs" required />
                </div>
                <div>
                  <label className="label-xs">Gross (g)</label>
                  <input type="number" step="0.001" value={grossWt} onChange={(e) => setGrossWt(e.target.value)} className="input-field tabular-nums text-xs" required />
                </div>
                <div>
                  <label className="label-xs">Stone (g)</label>
                  <input type="number" step="0.001" value={stoneWt} onChange={(e) => setStoneWt(e.target.value)} className="input-field tabular-nums text-xs" required />
                </div>
                <div>
                  <label className="label-xs">Net (g)</label>
                  <div className="rounded-xl bg-stone-100 px-3 py-2 font-mono text-xs font-semibold tabular-nums text-slate-900">
                    {netWtPreview.toFixed(3)}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-xs">Making Type</label>
                  <select value={makingType} onChange={(e) => setMakingType(e.target.value as "Percent" | "PerGram" | "Flat")} className="input-field text-xs">
                    <option value="Percent">Percent (%)</option>
                    <option value="PerGram">Per Gram</option>
                    <option value="Flat">Flat</option>
                  </select>
                </div>
                <div>
                  <label className="label-xs">Making Value</label>
                  <input type="number" step="0.01" value={makingValue} onChange={(e) => setMakingValue(e.target.value)} className="input-field tabular-nums text-xs" required />
                </div>
                <div>
                  <label className="label-xs">Stone Value (INR)</label>
                  <input type="number" step="0.01" value={stoneCost} onChange={(e) => setStoneCost(e.target.value)} className="input-field tabular-nums text-xs" required />
                </div>
              </div>

              {modalError && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{modalError}</p>}

              <div className="flex justify-end gap-2.5 border-t border-stone-100 pt-4">
                <button type="button" onClick={() => setShowMapModal(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={submitting || epcCheck?.isAvailable === false} className="btn-primary">
                  {submitting ? "Mapping..." : "Save Tag Mapping"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Re-Tag Modal */}
      {retagPiece && (
        <div className="modal-backdrop">
          <div className="card w-full max-w-lg p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Re-Tag {retagPiece.tagCode}</h2>
                <p className="text-xs text-slate-500">Current: <span className="font-mono">{retagPiece.rfidEpc}</span></p>
              </div>
              <button onClick={() => setRetagPiece(null)} className="rounded-xl p-1.5 hover:bg-stone-100">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleRetagSubmit} className="space-y-4">
              <div>
                <label className="label-xs">Replacement Pre-Encoded EPC *</label>
                <div className="flex gap-2">
                  <input
                    value={newEpc}
                    onChange={(e) => {
                      setNewEpc(e.target.value.toUpperCase());
                      setRetagCheck(null);
                    }}
                    className="input-field flex-1 font-mono text-xs"
                    required
                  />
                  <button type="button" onClick={() => void verifyEpc(newEpc, "retag")} className="btn-outline text-xs">
                    Check
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mock = generateMockEpc();
                      setNewEpc(mock);
                      void verifyEpc(mock, "retag");
                    }}
                    className="btn-dark text-xs"
                  >
                    Simulate
                  </button>
                </div>
                {retagCheck && (
                  <p className={`mt-1.5 text-xs font-medium ${retagCheck.isAvailable ? "text-emerald-700" : "text-red-700"}`}>
                    {retagCheck.isAvailable
                      ? "✓ Replacement EPC is available."
                      : `✕ Already mapped to ${retagCheck.assignedTagCode}.`}
                  </p>
                )}
              </div>
              <div>
                <label className="label-xs">New TID (Optional)</label>
                <input value={newTid} onChange={(e) => setNewTid(e.target.value)} className="input-field font-mono text-xs" />
              </div>
              <div>
                <label className="label-xs">Reason</label>
                <input value={retagReason} onChange={(e) => setRetagReason(e.target.value)} className="input-field text-xs" />
              </div>
              {retagError && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{retagError}</p>}
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button type="button" onClick={() => setRetagPiece(null)} className="btn-outline">Cancel</button>
                <button type="submit" disabled={submitting || retagCheck?.isAvailable === false} className="btn-primary">
                  Confirm Re-Tag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Piece Custody Timeline Modal */}
      {custodyPiece && (
        <div className="modal-backdrop">
          <div className="card max-h-[85vh] w-full max-w-lg overflow-y-auto p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Custody Timeline — {custodyPiece.tagCode}</h2>
                <p className="font-mono text-xs text-slate-500">{custodyPiece.rfidEpc}</p>
              </div>
              <button onClick={() => setCustodyPiece(null)} className="rounded-xl p-1.5 hover:bg-stone-100">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <div className="space-y-3 border-l-2 border-gold-200 pl-4">
              {custodyLogs.map((log) => (
                <div key={log.id} className="relative rounded-xl border border-stone-100 bg-stone-50/70 p-3 text-xs">
                  <span className="absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full bg-gold-500 ring-4 ring-white" />
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{log.action}</span>
                    <span className="text-[11px] font-normal text-slate-500">
                      {new Date(log.occurredAtUtc).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-600">
                    {log.fromLocationCode ? `${log.fromLocationCode} → ` : ""}
                    {log.toLocationCode ?? "—"} · {log.deviceId ?? "Unknown"}
                  </div>
                  {log.notes && <div className="mt-1 font-mono text-[11px] text-slate-500">{log.notes}</div>}
                </div>
              ))}
              {custodyLogs.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">No custody entries yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
