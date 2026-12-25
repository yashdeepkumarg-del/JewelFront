"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import {
  CheckCircle2,
  Plus,
  Radio,
  Receipt,
  ScanLine,
  Trash2,
  UserPlus,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  apiFetch,
  formatInr,
  getToken,
  type Branch,
  type Customer,
  type InvoiceDetail,
  type InvoiceSummary,
  type JewelPiece,
} from "@/lib/api";
import { attachHidRfidListener } from "@/lib/rfid/hidListener";
import { emitSimulatedBatch } from "@/lib/rfid/simulator";

interface BatchResolveResponse {
  matched: JewelPiece[];
  unknownEpcs: string[];
}

interface IncomingEstimate {
  id: string;
  branchId: string;
  customerName?: string;
  customerPhone?: string;
  epcs: string[];
  notes?: string;
  pushedAtUtc: string;
}

const HUB_URL = process.env.NEXT_PUBLIC_SIGNALR_HUB_URL ?? "http://localhost:5112/hubs/rfid";
type TenderMethod = "Cash" | "Upi" | "Card" | "BankTransfer" | "AdvanceReceipt";
const TENDER_METHODS: TenderMethod[] = ["Cash", "Upi", "Card", "BankTransfer", "AdvanceReceipt"];

export default function PosBillingPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");

  const [epcInput, setEpcInput] = useState("");
  const [cart, setCart] = useState<JewelPiece[]>([]);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [discounts, setDiscounts] = useState<Record<string, string>>({});

  const [oldGoldGross, setOldGoldGross] = useState("0");
  const [oldGoldPurity, setOldGoldPurity] = useState("91.6");
  const [oldGoldRate, setOldGoldRate] = useState("7650");

  const [tenders, setTenders] = useState<Record<TenderMethod, string>>({
    Cash: "0",
    Upi: "0",
    Card: "0",
    BankTransfer: "0",
    AdvanceReceipt: "0",
  });
  const [invoiceRemark, setInvoiceRemark] = useState("");
  const [recentInvoices, setRecentInvoices] = useState<InvoiceSummary[]>([]);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");
  const [committing, setCommitting] = useState(false);
  const [hubStatus, setHubStatus] = useState("Offline");
  const [estimates, setEstimates] = useState<IncomingEstimate[]>([]);

  const loadBootstrap = async () => {
    try {
      const [b, c, inv] = await Promise.all([
        apiFetch<Branch[]>("v1/branches"),
        apiFetch<Customer[]>("v1/customers"),
        apiFetch<InvoiceSummary[]>("v1/invoices"),
      ]);
      setBranches(b);
      if (!branchId && b[0]) setBranchId(b[0].id);
      setCustomers(c);
      if (!customerId && c[0]) setCustomerId(c[0].id);
      setRecentInvoices(inv);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to access POS.");
    }
  };

  useEffect(() => {
    void loadBootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!branchId) return;
    return attachHidRfidListener((read) => {
      void resolveEpcs([read.epc]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  useEffect(() => {
    const token = getToken();
    if (!branchId || !token) return;

    const conn = new HubConnectionBuilder()
      .withUrl(HUB_URL, { accessTokenFactory: () => token })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    conn.on("EstimatePushed", (payload: IncomingEstimate) => {
      setEstimates((prev) => [payload, ...prev].slice(0, 5));
    });

    conn
      .start()
      .then(() => conn.invoke("JoinBranch", branchId))
      .then(() => setHubStatus("Live"))
      .catch(() => setHubStatus("Offline"));

    return () => {
      void conn.stop();
    };
  }, [branchId]);

  const resolveEpcs = async (epcs: string[]) => {
    setError("");
    setSuccessMsg("");
    try {
      const activeBranch = branchId || branches[0]?.id;
      if (!activeBranch) throw new Error("No showroom loaded. Please sign in first.");
      const res = await apiFetch<BatchResolveResponse>("v1/pieces/batch-resolve", {
        method: "POST",
        body: JSON.stringify({ branchId: activeBranch, epcs }),
      });

      const soldOnes = res.matched.filter((m) => m.status === "Sold");
      const sellable = res.matched.filter((m) => m.status !== "Sold");

      setCart((prev) => {
        const existing = new Set(prev.map((x) => x.rfidEpc));
        return [...prev, ...sellable.filter((m) => !existing.has(m.rfidEpc))];
      });

      const warnings: string[] = [];
      if (soldOnes.length > 0) warnings.push(`Skipped already sold tag(s): ${soldOnes.map((x) => x.tagCode).join(", ")}`);
      if (res.unknownEpcs.length > 0) warnings.push(`Unknown EPCs: ${res.unknownEpcs.join(", ")}`);
      if (warnings.length > 0) setError(warnings.join(" · "));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch EPC resolve failed.");
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const created = await apiFetch<Customer>("v1/customers", {
        method: "POST",
        body: JSON.stringify({ fullName: newCustName, phone: newCustPhone }),
      });
      setCustomers((prev) => [created, ...prev]);
      setCustomerId(created.id);
      setNewCustName("");
      setNewCustPhone("");
      setShowNewCustomer(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create customer.");
    }
  };

  const grossTotal = cart.reduce((sum, p) => {
    const disc = Number(discounts[p.id] || 0);
    const taxable = Math.max(0, (p.estimatedPrice?.taxableAmount ?? 0) - disc);
    return sum + taxable + Math.round(taxable * 0.03 * 100) / 100;
  }, 0);
  const subtotal = cart.reduce(
    (sum, p) => sum + Math.max(0, (p.estimatedPrice?.taxableAmount ?? 0) - Number(discounts[p.id] || 0)),
    0
  );
  const gstTotal = Math.round(subtotal * 0.03 * 100) / 100;
  const oldGoldCredit =
    Math.round(Number(oldGoldGross || 0) * (Number(oldGoldPurity || 0) / 100) * Number(oldGoldRate || 0) * 100) / 100;
  const netPayable = Math.max(0, Math.round((grossTotal - oldGoldCredit) * 100) / 100);
  const tenderSum = TENDER_METHODS.reduce((s, m) => s + Number(tenders[m] || 0), 0);
  const balance = Math.round((netPayable - tenderSum) * 100) / 100;

  const fillRemaining = (method: TenderMethod) => {
    const otherSum = TENDER_METHODS.filter((m) => m !== method).reduce((s, m) => s + Number(tenders[m] || 0), 0);
    const rem = Math.max(0, Math.round((netPayable - otherSum) * 100) / 100);
    setTenders((prev) => ({ ...prev, [method]: rem.toFixed(2) }));
  };

  const handleCommitInvoice = async () => {
    if (cart.length === 0 || !customerId || !branchId) return;
    setError("");
    setSuccessMsg("");
    setCommitting(true);
    try {
      const created = await apiFetch<InvoiceDetail>("v1/invoices", {
        method: "POST",
        body: JSON.stringify({
          branchId,
          customerId,
          items: cart.map((p) => ({
            pieceId: p.id,
            discountAmount: Number(discounts[p.id] || 0),
            gstPercent: 3.0,
            itemRemark: remarks[p.id] || null,
          })),
          oldGoldExchanges:
            Number(oldGoldGross || 0) > 0
              ? [{
                  metalType: "Gold",
                  grossWeightGrams: Number(oldGoldGross),
                  purityPercent: Number(oldGoldPurity),
                  exchangeRatePerGram: Number(oldGoldRate),
                }]
              : [],
          payments: TENDER_METHODS.filter((m) => Number(tenders[m] || 0) > 0).map((m) => ({
            method: m,
            amount: Number(tenders[m]),
          })),
          remarks: invoiceRemark || null,
        }),
      });
      setSuccessMsg(`Invoice ${created.summary.invoiceNumber} committed (${formatInr(created.summary.netPayableAmount)}). Pieces marked Sold.`);
      setCart([]);
      setRemarks({});
      setDiscounts({});
      setOldGoldGross("0");
      setTenders({ Cash: "0", Upi: "0", Card: "0", BankTransfer: "0", AdvanceReceipt: "0" });
      setInvoiceRemark("");
      setRecentInvoices(await apiFetch<InvoiceSummary[]>("v1/invoices"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to commit invoice.");
    } finally {
      setCommitting(false);
    }
  };

  return (
    <AppShell
      title="Jewellery POS Register"
      subtitle="Batch counter RFID pad billing, dynamic weight + 3% GST, old gold exchange & split tenders."
      actions={
        <div className={`pill border ${
          hubStatus === "Live"
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-stone-200 bg-white text-slate-500"
        }`}>
          <Radio className="h-3.5 w-3.5" />
          Handheld Feed: {hubStatus}
        </div>
      }
    >
      {successMsg && (
        <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {error && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">{error}</div>}

      {estimates.length > 0 && (
        <div className="mb-5 space-y-2 rounded-2xl border border-gold-300 bg-gold-50 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-gold-700">
            <Radio className="h-3.5 w-3.5" />
            Incoming Handheld Estimates (Live SignalR)
          </div>
          {estimates.map((est) => (
            <div key={est.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-sm">
              <div>
                <span className="font-semibold text-slate-900">{est.customerName ?? "Walk-in"}</span>
                <span className="ml-2 text-slate-500">{est.epcs.length} item(s)</span>
                {est.notes && <span className="ml-2 italic text-slate-400">{est.notes}</span>}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    void resolveEpcs(est.epcs);
                    setEstimates((prev) => prev.filter((x) => x.id !== est.id));
                  }}
                  className="btn-primary px-3 py-1 text-xs"
                >
                  Load into Cart
                </button>
                <button onClick={() => setEstimates((prev) => prev.filter((x) => x.id !== est.id))} className="btn-outline px-2.5 py-1 text-xs">
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Register Pane */}
        <div className="space-y-6 xl:col-span-8">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap gap-2.5 border-b border-stone-200/80 bg-stone-50/60 p-4">
              <input
                value={epcInput}
                onChange={(e) => setEpcInput(e.target.value)}
                placeholder="Scan via HID pad, paste EPC(s), or click Simulate Counter Pad..."
                className="input-field flex-1 font-mono text-xs"
              />
              <button
                onClick={() => {
                  const list = epcInput.split(/[,\s]+/).filter(Boolean);
                  if (list.length > 0) void resolveEpcs(list);
                }}
                className="btn-dark text-xs"
              >
                Resolve EPC
              </button>
              <button onClick={() => void resolveEpcs(emitSimulatedBatch().map((r) => r.epc))} className="btn-primary text-xs">
                <ScanLine className="h-3.5 w-3.5" />
                Simulate Counter Pad
              </button>
            </div>

            <div className="divide-y divide-stone-100 p-4">
              {cart.map((item) => {
                const disc = Number(discounts[item.id] || 0);
                const taxable = Math.max(0, (item.estimatedPrice?.taxableAmount ?? 0) - disc);
                const lineTotal = Math.round(taxable * 1.03 * 100) / 100;
                return (
                  <div key={item.id} className="space-y-3 py-4 first:pt-1 last:pb-1">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-xs font-bold text-gold-700 ring-1 ring-gold-200">
                          {item.purity}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">
                            {item.designName} <span className="font-mono text-xs text-slate-500">({item.tagCode})</span>
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-slate-500">{item.rfidEpc}</div>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                            <span className="pill bg-stone-100 text-slate-700">Net {item.netWeightGrams.toFixed(3)} g</span>
                            {item.estimatedPrice && (
                              <>
                                <span className="pill bg-gold-50 text-gold-700">Metal {formatInr(item.estimatedPrice.metalValue)}</span>
                                <span className="pill bg-indigo-50 text-indigo-700">Making {formatInr(item.estimatedPrice.makingCharge)}</span>
                                {item.estimatedPrice.stoneValuation > 0 && (
                                  <span className="pill bg-emerald-50 text-emerald-700">Stone {formatInr(item.estimatedPrice.stoneValuation)}</span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-semibold tabular-nums text-slate-900">{formatInr(lineTotal)}</div>
                        <button
                          onClick={() => setCart((prev) => prev.filter((x) => x.id !== item.id))}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:pl-[52px]">
                      <input
                        value={remarks[item.id] ?? ""}
                        onChange={(e) => setRemarks((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        placeholder="Per-item remark (ring sizing, hallmark verified...)"
                        className="input-field flex-1 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={discounts[item.id] ?? "0"}
                        onChange={(e) => setDiscounts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        placeholder="Disc ₹"
                        className="input-field w-32 py-1.5 text-xs tabular-nums"
                      />
                    </div>
                  </div>
                );
              })}
              {cart.length === 0 && (
                <div className="py-14 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-slate-400">
                    <Receipt className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-600">Cart is empty</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Place ornaments on the counter RFID pad or click <strong>Simulate Counter Pad</strong>.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-stone-200/80 bg-stone-50/50 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Recent Invoices</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Invoice #</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5 text-center">Items</th>
                    <th className="px-4 py-2.5 text-right">Old Gold</th>
                    <th className="px-5 py-2.5 text-right">Net Payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {recentInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-gold-50/30">
                      <td className="px-5 py-3 font-mono font-semibold text-gold-700">
                        <Link href={`/admin/pos/invoices/${inv.id}`} className="hover:underline">
                          {inv.invoiceNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{inv.customerName}</td>
                      <td className="px-4 py-3 text-center tabular-nums">{inv.itemCount}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-emerald-700">{formatInr(inv.oldGoldCreditAmount)}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900">{formatInr(inv.netPayableAmount)}</td>
                    </tr>
                  ))}
                  {recentInvoices.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-6 text-center text-slate-400">No invoices committed yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Checkout Panel */}
        <div className="space-y-4 xl:col-span-4">
          <div className="card space-y-4 p-5 xl:sticky xl:top-24">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Customer</label>
                <button
                  type="button"
                  onClick={() => setShowNewCustomer((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-gold-700 hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" /> New
                </button>
              </div>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="input-field text-xs">
                {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.phone})</option>)}
              </select>

              {showNewCustomer && (
                <form onSubmit={handleAddCustomer} className="mt-2.5 space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <input value={newCustName} onChange={(e) => setNewCustName(e.target.value)} placeholder="Full name" className="input-field py-1.5 text-xs" required />
                  <input value={newCustPhone} onChange={(e) => setNewCustPhone(e.target.value)} placeholder="Phone" className="input-field py-1.5 text-xs" required />
                  <button type="submit" className="btn-dark w-full py-1.5 text-xs">
                    <Plus className="h-3.5 w-3.5" /> Save Customer
                  </button>
                </form>
              )}
            </div>

            <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-3.5">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Old Gold Exchange
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] text-slate-500">Gross (g)</label>
                  <input value={oldGoldGross} onChange={(e) => setOldGoldGross(e.target.value)} className="input-field px-2 py-1.5 text-xs tabular-nums" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-slate-500">Purity %</label>
                  <input value={oldGoldPurity} onChange={(e) => setOldGoldPurity(e.target.value)} className="input-field px-2 py-1.5 text-xs tabular-nums" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-slate-500">Rate/g</label>
                  <input value={oldGoldRate} onChange={(e) => setOldGoldRate(e.target.value)} className="input-field px-2 py-1.5 text-xs tabular-nums" />
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl bg-obsidian-900 p-4 text-sm text-white">
              <div className="flex justify-between text-slate-300">
                <span>Taxable Subtotal</span>
                <span className="tabular-nums">{formatInr(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>GST (3%)</span>
                <span className="tabular-nums">{formatInr(gstTotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Old Gold Credit</span>
                <span className="tabular-nums">− {formatInr(oldGoldCredit)}</span>
              </div>
              <div className="flex justify-between border-t border-white/15 pt-2.5 text-lg font-semibold">
                <span>Net Payable</span>
                <span className="tabular-nums text-gold-300">{formatInr(netPayable)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Split Tender Settlement
              </div>
              {TENDER_METHODS.map((method) => (
                <div key={method} className="flex items-center gap-2">
                  <span className="w-24 text-xs font-medium text-slate-700">{method}</span>
                  <input
                    type="number"
                    step="0.01"
                    value={tenders[method]}
                    onChange={(e) => setTenders((prev) => ({ ...prev, [method]: e.target.value }))}
                    className="input-field flex-1 py-1.5 text-xs tabular-nums"
                  />
                  <button type="button" onClick={() => fillRemaining(method)} className="btn-outline px-2.5 py-1.5 text-[11px]">
                    Fill
                  </button>
                </div>
              ))}
              <div className={`text-right text-xs font-semibold tabular-nums ${Math.abs(balance) <= 1 ? "text-emerald-700" : "text-amber-700"}`}>
                Balance Remaining: {formatInr(balance)}
              </div>
            </div>

            <input
              value={invoiceRemark}
              onChange={(e) => setInvoiceRemark(e.target.value)}
              placeholder="Invoice remark (optional)..."
              className="input-field py-1.5 text-xs"
            />

            <button
              type="button"
              disabled={committing || cart.length === 0 || !customerId || Math.abs(balance) > 1}
              onClick={() => void handleCommitInvoice()}
              className="btn-primary w-full py-3 text-sm font-semibold"
            >
              {committing ? "Committing Invoice..." : "Commit Invoice"}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
