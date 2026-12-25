"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Gem, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch, formatInr, type InvoiceDetail } from "@/lib/api";

export default function InvoicePrintPage() {
  const params = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params?.id) return;
    apiFetch<InvoiceDetail>(`v1/invoices/${params.id}`)
      .then(setInvoice)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load invoice."));
  }, [params?.id]);

  return (
    <AppShell
      title="Tax Invoice"
      subtitle="Immutable GST billing snapshot."
      actions={
        <div className="flex items-center gap-2 print:hidden">
          <Link href="/admin/pos/billing" className="btn-outline text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to POS
          </Link>
          <button onClick={() => window.print()} className="btn-dark text-xs">
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>
      }
    >
      {error && <div className="rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-700">{error}</div>}

      {invoice && (
        <div className="card mx-auto max-w-4xl overflow-hidden shadow-elevated print:rounded-none print:border-0 print:shadow-none">
          <div className="h-1.5 bg-gradient-to-r from-gold-300 via-gold-500 to-gold-700" />
          <div className="p-8 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-obsidian-900 text-gold-300">
                  <Gem className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900">
                    JewelFront Heritage Jewellers
                  </h2>
                  <p className="text-xs text-slate-500">Tax Invoice · GST 3% Fine Jewellery</p>
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-mono text-base font-bold text-slate-900">{invoice.summary.invoiceNumber}</div>
                <div className="mt-0.5 text-slate-500">{new Date(invoice.summary.invoiceDateUtc).toLocaleString()}</div>
                <div className="mt-2 inline-block rounded-lg bg-gold-50 px-2.5 py-1 font-medium text-gold-700">
                  Customer: {invoice.summary.customerName}
                </div>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-2">Ornament / EPC</th>
                    <th className="py-2.5 pr-2 text-right">Net Wt</th>
                    <th className="py-2.5 pr-2 text-right">Rate/g</th>
                    <th className="py-2.5 pr-2 text-right">Metal</th>
                    <th className="py-2.5 pr-2 text-right">Making</th>
                    <th className="py-2.5 pr-2 text-right">Stone</th>
                    <th className="py-2.5 pr-2 text-right">GST</th>
                    <th className="py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-2">
                        <div className="font-mono font-semibold text-slate-900">{item.tagCodeSnapshot}</div>
                        <div className="font-mono text-[10px] text-slate-500">{item.rfidEpcSnapshot}</div>
                        {item.itemRemark && <div className="mt-0.5 text-[11px] italic text-slate-600">{item.itemRemark}</div>}
                      </td>
                      <td className="py-3 pr-2 text-right font-mono tabular-nums">{item.netWeightGrams.toFixed(3)} g</td>
                      <td className="py-3 pr-2 text-right tabular-nums">{formatInr(item.metalRateAtSale)}</td>
                      <td className="py-3 pr-2 text-right tabular-nums">{formatInr(item.metalValue)}</td>
                      <td className="py-3 pr-2 text-right tabular-nums">{formatInr(item.makingCharged)}</td>
                      <td className="py-3 pr-2 text-right tabular-nums">{formatInr(item.stoneValuation)}</td>
                      <td className="py-3 pr-2 text-right tabular-nums">{formatInr(item.gstAmount)}</td>
                      <td className="py-3 text-right font-semibold tabular-nums text-slate-900">{formatInr(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-8 grid gap-6 border-t border-stone-200 pt-6 sm:grid-cols-2">
              <div className="rounded-xl bg-stone-50 p-4 text-xs">
                <div className="mb-2 font-semibold uppercase tracking-wider text-slate-500">Settlement Breakdown</div>
                {invoice.payments.map((p) => (
                  <div key={p.id} className="flex justify-between py-1 text-slate-700">
                    <span>{p.method}</span>
                    <span className="font-semibold tabular-nums">{formatInr(p.amount)}</span>
                  </div>
                ))}
                {invoice.remarks && <p className="mt-3 border-t border-stone-200 pt-2 italic text-slate-500">Remarks: {invoice.remarks}</p>}
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Subtotal</span>
                  <span className="tabular-nums">{formatInr(invoice.summary.subtotalAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST (3%)</span>
                  <span className="tabular-nums">{formatInr(invoice.summary.gstAmount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Old Gold Credit</span>
                  <span className="tabular-nums">− {formatInr(invoice.summary.oldGoldCreditAmount)}</span>
                </div>
                <div className="flex justify-between border-t-2 border-gold-300 pt-2.5 text-lg font-bold text-slate-900">
                  <span>Net Payable</span>
                  <span className="tabular-nums">{formatInr(invoice.summary.netPayableAmount)}</span>
                </div>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-8 border-t border-dashed border-stone-300 pt-6 text-center text-xs text-slate-500">
              <div>Customer Signature</div>
              <div>Authorized Signatory</div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
