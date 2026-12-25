"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Cpu, Radio, Send, ShieldAlert, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch, type AuditSessionSummary, type StorageLocation } from "@/lib/api";
import { attachHidRfidListener } from "@/lib/rfid/hidListener";
import { emitSimulatedBatch } from "@/lib/rfid/simulator";
import type { RfidConnectionMode, RfidTagRead } from "@/lib/rfid/types";
import { isWebSerialSupported, WebSerialRfidClient } from "@/lib/rfid/webSerialClient";
import { WsBridgeRfidClient } from "@/lib/rfid/wsBridgeClient";

interface AuditLogDetail {
  id: string;
  pieceId?: string;
  tagCode?: string;
  designName?: string;
  rfidEpc: string;
  matchResult: string;
  rssi?: number;
  isResolved: boolean;
  resolutionNote?: string;
}

interface AuditSessionDetail {
  summary: AuditSessionSummary;
  logs: AuditLogDetail[];
}

const DEFAULT_WS = process.env.NEXT_PUBLIC_RFID_BRIDGE_WS ?? "ws://localhost:9090/rfid";

function rssiBars(rssi?: number): number {
  if (rssi === undefined) return 2;
  if (rssi >= -45) return 4;
  if (rssi >= -55) return 3;
  if (rssi >= -68) return 2;
  return 1;
}

export default function RfidConsolePage() {
  const [mode, setMode] = useState<RfidConnectionMode>("simulator");
  const [wsUrl, setWsUrl] = useState(DEFAULT_WS);
  const [statusMsg, setStatusMsg] = useState("Simulator ready (no hardware required).");
  const [reads, setReads] = useState<RfidTagRead[]>([]);
  const [sessions, setSessions] = useState<AuditSessionSummary[]>([]);
  const [locations, setLocations] = useState<StorageLocation[]>([]);
  const [auditLocationId, setAuditLocationId] = useState("");
  const [activeDetail, setActiveDetail] = useState<AuditSessionDetail | null>(null);
  const [banner, setBanner] = useState("");
  const [error, setError] = useState("");

  const serialRef = useRef(new WebSerialRfidClient());
  const wsRef = useRef(new WsBridgeRfidClient());

  const pushRead = (read: RfidTagRead) => {
    setReads((prev) => {
      if (prev.some((r) => r.epc === read.epc)) {
        return prev.map((r) => (r.epc === read.epc ? read : r));
      }
      return [read, ...prev].slice(0, 50);
    });
  };

  const loadData = async () => {
    try {
      const [s, l] = await Promise.all([
        apiFetch<AuditSessionSummary[]>("v1/rfid/sessions"),
        apiFetch<StorageLocation[]>("v1/storage-locations"),
      ]);
      setSessions(s);
      setLocations(l);
      if (!auditLocationId && l.find((x) => x.code === "TRY-G01")) {
        setAuditLocationId(l.find((x) => x.code === "TRY-G01")!.id);
      } else if (!auditLocationId && l[0]) {
        setAuditLocationId(l[0].id);
      }
    } catch {
      // unauthenticated
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const wsClient = wsRef.current;
    const serialClient = serialRef.current;
    const detachHid = mode === "hid" ? attachHidRfidListener(pushRead) : undefined;
    if (mode === "hid") {
      setStatusMsg("HID Keyboard Wedge listening — focus outside inputs and scan.");
    }
    return () => {
      detachHid?.();
      if (mode !== "websocket") wsClient.disconnect();
      if (mode !== "webserial") void serialClient.disconnect();
    };
  }, [mode]);

  const handleConnectWs = () => {
    setMode("websocket");
    wsRef.current.connect(wsUrl, pushRead, (_ok, msg) => setStatusMsg(msg));
  };

  const handleConnectSerial = async () => {
    setMode("webserial");
    if (!isWebSerialSupported()) {
      setStatusMsg("WebSerial not supported in this browser. Use Chrome/Edge or WebSocket Bridge.");
      return;
    }
    try {
      await serialRef.current.connect(pushRead);
      setStatusMsg("WebSerial reader connected.");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to open serial port.");
    }
  };

  const handleSimulate = () => {
    setMode("simulator");
    for (const r of emitSimulatedBatch()) pushRead(r);
    setStatusMsg("Emitted simulated 4-tag counter tray read.");
  };

  const handleSubmitAudit = async () => {
    setError("");
    setBanner("");
    const loc = locations.find((l) => l.id === auditLocationId);
    if (!loc) {
      setError("Select a tray/vault location first.");
      return;
    }
    const scanPayload = reads.length > 0 ? reads : emitSimulatedBatch();
    try {
      const detail = await apiFetch<AuditSessionDetail>("v1/rfid/sessions/reconcile", {
        method: "POST",
        body: JSON.stringify({
          branchId: loc.branchId,
          storageLocationId: loc.id,
          deviceId: `WEB-${mode.toUpperCase()}`,
          scans: scanPayload.map((r) => ({ rfidEpc: r.epc, rssi: r.rssi ?? -48 })),
          notes: "Submitted from RFID Console",
        }),
      });
      setActiveDetail(detail);
      setBanner(`Audit reconciled for ${loc.code}: ${detail.summary.totalMatched} matched, ${detail.summary.totalMissing} missing, ${detail.summary.totalMisplaced} misplaced.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit audit.");
    }
  };

  const handlePushEstimate = async () => {
    setError("");
    setBanner("");
    const branchId = locations[0]?.branchId;
    if (!branchId) {
      setError("No showroom loaded.");
      return;
    }
    const epcs = reads.length > 0 ? reads.map((r) => r.epc) : emitSimulatedBatch().map((r) => r.epc);
    try {
      await apiFetch("v1/rfid/estimates/push", {
        method: "POST",
        body: JSON.stringify({
          branchId,
          customerName: "Walk-in VIP Customer",
          customerPhone: "9820112233",
          epcs,
          notes: "Live SignalR handoff test",
        }),
      });
      setBanner(`Pushed ${epcs.length} EPC(s) live to POS via SignalR!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to push estimate.");
    }
  };

  const openSession = async (sessionId: string) => {
    try {
      const detail = await apiFetch<AuditSessionDetail>(`v1/rfid/sessions/${sessionId}`);
      setActiveDetail(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load session detail.");
    }
  };

  const resolveLog = async (sessionId: string, logId: string, moveToScannedLocation: boolean) => {
    try {
      await apiFetch(`v1/rfid/sessions/${sessionId}/resolve-misplaced`, {
        method: "POST",
        body: JSON.stringify({
          logId,
          moveToScannedLocation,
          note: moveToScannedLocation ? "Moved to scanned tray via console" : "Marked resolved via console",
        }),
      });
      await openSession(sessionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve discrepancy.");
    }
  };

  return (
    <AppShell
      title="RFID Pad & Audit Console"
      subtitle="Hardware reader bridge, live EPC telemetry, SignalR estimate push, and discrepancy resolution."
      actions={
        <button onClick={() => void handlePushEstimate()} className="btn-primary">
          <Send className="h-4 w-4" />
          Push Estimate to POS
        </button>
      }
    >
      {banner && <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{banner}</div>}
      {error && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Dark Reader Status Bar */}
          <div className="card overflow-hidden bg-obsidian-900 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500/20 text-gold-300">
                  <Radio className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span>Counter Reader Mode:</span>
                    <span className="uppercase text-gold-300">{mode}</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{statusMsg}</div>
                </div>
              </div>
              <button onClick={() => setReads([])} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10">
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-white/5 p-1">
                {(["hid", "webserial", "websocket", "simulator"] as RfidConnectionMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      if (m === "websocket") handleConnectWs();
                      else if (m === "webserial") void handleConnectSerial();
                      else if (m === "simulator") handleSimulate();
                      else setMode("hid");
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
                      mode === m ? "bg-gold-500 text-obsidian-900 shadow" : "text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <input
                value={wsUrl}
                onChange={(e) => setWsUrl(e.target.value)}
                className="w-full max-w-xs rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Audit Action Bar + Live Reads */}
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 bg-stone-50/60 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-gold-600" />
                <span className="text-sm font-semibold text-slate-900">Captured EPC Stream</span>
                <span className="pill bg-slate-200/70 text-slate-700">{reads.length} tags</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select value={auditLocationId} onChange={(e) => setAuditLocationId(e.target.value)} className="input-field w-auto py-1.5 text-xs">
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.code} — {l.name}</option>)}
                </select>
                <button onClick={() => void handleSubmitAudit()} className="btn-dark py-1.5 text-xs">
                  Reconcile Tray Audit
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">EPC</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Signal (RSSI)</th>
                    <th className="px-5 py-3 text-right">Read Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {reads.map((r) => {
                    const bars = rssiBars(r.rssi);
                    return (
                      <tr key={r.epc} className="hover:bg-gold-50/30">
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">{r.epc}</td>
                        <td className="px-4 py-3">
                          <span className="pill bg-gold-50 uppercase text-gold-700">{r.source}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex items-end gap-0.5">
                              {[1, 2, 3, 4].map((idx) => (
                                <span
                                  key={idx}
                                  className={`w-1 rounded-sm ${idx <= bars ? "bg-emerald-500" : "bg-stone-200"}`}
                                  style={{ height: `${6 + idx * 3}px` }}
                                />
                              ))}
                            </div>
                            <span className="font-mono text-xs tabular-nums text-slate-600">
                              {r.rssi !== undefined ? `${r.rssi} dBm` : "—"}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right text-xs tabular-nums text-slate-500">
                          {new Date(r.readAtIso).toLocaleTimeString()}
                        </td>
                      </tr>
                    );
                  })}
                  {reads.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-12 text-center text-sm text-slate-400">
                        No EPC reads yet. Click <strong>simulator</strong> above to emit a mock tray or connect a reader.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Audit Sessions Sidebar */}
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-gold-600" />
            <h2 className="text-base font-semibold text-slate-900">Recent Audit Sessions</h2>
          </div>
          <div className="space-y-3">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => void openSession(s.id)}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50/50 p-3.5 text-left transition hover:border-gold-300 hover:bg-gold-50/40"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                  <span>{s.locationCode ?? "Full Showroom"}</span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-stone-200">
                    {s.deviceId}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {new Date(s.startedAtUtc).toLocaleString()}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-xs font-semibold tabular-nums">
                  <div className="rounded-lg bg-emerald-50 py-1.5 text-emerald-700 ring-1 ring-emerald-200/70">
                    ✓ {s.totalMatched}
                  </div>
                  <div className="rounded-lg bg-red-50 py-1.5 text-red-700 ring-1 ring-red-200/70">
                    ! {s.totalMissing}
                  </div>
                  <div className="rounded-lg bg-amber-50 py-1.5 text-amber-800 ring-1 ring-amber-200/70">
                    ↔ {s.totalMisplaced}
                  </div>
                </div>
              </button>
            ))}
            {sessions.length === 0 && <p className="py-8 text-center text-xs text-slate-400">No audits submitted yet.</p>}
          </div>
        </div>
      </div>

      {/* Audit Detail Modal */}
      {activeDetail && (
        <div className="modal-backdrop">
          <div className="card max-h-[88vh] w-full max-w-3xl overflow-y-auto p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Audit Detail — {activeDetail.summary.locationCode ?? "Full Showroom"}
                </h2>
                <p className="text-xs text-slate-500">
                  {activeDetail.summary.deviceId} · {new Date(activeDetail.summary.startedAtUtc).toLocaleString()}
                </p>
              </div>
              <button onClick={() => setActiveDetail(null)} className="rounded-xl p-1.5 hover:bg-stone-100">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-2">Tag / EPC</th>
                    <th className="py-2 pr-2">Result</th>
                    <th className="py-2 pr-2">RSSI</th>
                    <th className="py-2 text-right">Resolution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {activeDetail.logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 pr-2">
                        <div className="font-semibold text-slate-900">
                          {log.tagCode ?? "Unknown"} {log.designName ? `— ${log.designName}` : ""}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">{log.rfidEpc}</div>
                      </td>
                      <td className="py-3 pr-2">
                        <span className={`pill ${
                          log.matchResult === "Matched"
                            ? "bg-emerald-50 text-emerald-700"
                            : log.matchResult === "Missing"
                            ? "bg-red-50 text-red-700"
                            : log.matchResult === "Misplaced"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-purple-50 text-purple-700"
                        }`}>
                          {log.matchResult}
                        </span>
                      </td>
                      <td className="py-3 pr-2 font-mono">{log.rssi !== undefined ? `${log.rssi} dBm` : "—"}</td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {log.isResolved ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
                          </span>
                        ) : log.matchResult === "Misplaced" ? (
                          <button
                            onClick={() => void resolveLog(activeDetail.summary.id, log.id, true)}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium text-amber-800 hover:bg-amber-100"
                          >
                            Move Here &amp; Resolve
                          </button>
                        ) : log.matchResult !== "Matched" ? (
                          <button
                            onClick={() => void resolveLog(activeDetail.summary.id, log.id, false)}
                            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-stone-50"
                          >
                            Mark Resolved
                          </button>
                        ) : (
                          <span className="text-slate-400">OK</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
