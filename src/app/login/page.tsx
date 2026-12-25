"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Gem, Lock, Radio, ShieldCheck, TrendingUp } from "lucide-react";
import { apiFetch, saveSession, type AuthUser } from "@/lib/api";

interface LoginResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: AuthUser;
}

const DEMO_ACCOUNTS = [
  { label: "App Admin", desc: "Full access", email: "admin@jewelfront.local", pass: "Admin@12345" },
  { label: "Showroom Admin", desc: "Rates & trays", email: "showroom@jewelfront.local", pass: "Showroom@12345" },
  { label: "Counter Cashier", desc: "POS billing", email: "cashier@jewelfront.local", pass: "Cashier@12345" },
  { label: "Vault Operator", desc: "RFID audits", email: "vault@jewelfront.local", pass: "Vault@12345" },
];

const HIGHLIGHTS = [
  { icon: Radio, title: "Pre-Encoded UHF RFID Mapping", desc: "Instant EPC/TID binding without thermal printer lock-in" },
  { icon: TrendingUp, title: "Live Metal Rate Engine", desc: "Automatic net weight, making charges, and 3% GST calculation" },
  { icon: ShieldCheck, title: "Tamper-Evident Custody Trail", desc: "Every vault move, audit sweep, re-tag, and sale logged" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@jewelfront.local");
  const [password, setPassword] = useState("Admin@12345");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<LoginResponse>("v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      saveSession(res.accessToken, res.user);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Editorial Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-obsidian-900 p-12 text-white lg:col-span-6 lg:flex xl:col-span-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-amber-600/10 blur-3xl" />

        <div className="relative flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 via-gold-500 to-gold-700 text-obsidian-900 shadow-gold">
            <Gem className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xl font-semibold tracking-tight">JewelFront</div>
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold-300">
              Heritage Jewellery Suite
            </div>
          </div>
        </div>

        <div className="relative max-w-xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-500/10 px-3.5 py-1 text-xs font-medium text-gold-200">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
            UHF RFID ERP · POS · Handheld Companion
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Precision control for every <span className="text-gold-300">gram, tray,</span> and showroom counter.
          </h1>
          <p className="text-base leading-relaxed text-slate-400">
            Built for serialized fine jewellery retail — live rate billing, counter RFID pad sweeps,
            Android vault audits, and Karigar workshop tracking in one unified console.
          </p>

          <div className="grid gap-4 pt-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-500/15 text-gold-300">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{title}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-slate-500">
          <Lock className="h-3.5 w-3.5" />
          Protected by 3-tier Showroom RBAC &amp; JWT access scoping
        </div>
      </div>

      {/* Sign In Form Panel */}
      <div className="flex items-center justify-center bg-ivory p-6 lg:col-span-6 xl:col-span-5">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-600 text-obsidian-900">
              <Gem className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-semibold text-slate-900">JewelFront</div>
              <div className="text-[11px] uppercase tracking-widest text-gold-600">RFID ERP &amp; POS</div>
            </div>
          </div>

          <div className="card p-8 shadow-elevated">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h2>
              <p className="mt-1 text-sm text-slate-500">Sign in with your showroom account to continue.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-xs">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-xs">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}
              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? "Signing in..." : "Sign in to Showroom"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 border-t border-stone-200 pt-5">
              <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick-Fill Dev Roles
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acct) => {
                  const selected = email === acct.email;
                  return (
                    <button
                      key={acct.email}
                      type="button"
                      onClick={() => {
                        setEmail(acct.email);
                        setPassword(acct.pass);
                      }}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? "border-gold-400 bg-gold-50 text-gold-700"
                          : "border-stone-200 bg-stone-50/70 text-slate-700 hover:border-stone-300 hover:bg-stone-100"
                      }`}
                    >
                      <div className="text-xs font-semibold">{acct.label}</div>
                      <div className="text-[11px] text-slate-500">{acct.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Android Handheld Companion Promo Link */}
          <div className="card p-4">
            <Link
              href="/download-app"
              className="group flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-white p-1 shadow-sm">
                  <img
                    src="/images/android-app-icon.jpg"
                    alt="Android App"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Download Android App</div>
                  <div className="text-[11px] text-slate-600">
                    View screenshots &amp; get the handheld APK
                  </div>
                </div>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-emerald-700 shadow-sm transition group-hover:bg-emerald-600 group-hover:text-white">
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
