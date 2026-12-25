"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Gem,
  LocateFixed,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
} from "lucide-react";

const SCREENSHOTS = [
  {
    id: "login",
    title: "Staff Sign-In",
    subtitle: "Clean dedicated login screen with offline demo access and admin-only server settings.",
    src: "/images/app-screens/login.png",
    fallback: "/images/app-screens/check.png",
    tag: "Welcome",
  },
  {
    id: "check",
    title: "Check Stock",
    subtitle: "Pick a tray, pull the trigger, and hear a crisp beep as items show Found, Missing, or Wrong Tray.",
    src: "/images/app-screens/check-live.png",
    fallback: "/images/app-screens/check.png",
    tag: "Tray Audit",
  },
  {
    id: "find",
    title: "Find Missing Item",
    subtitle: "Visual proximity meter + speeding Geiger beep guides staff straight to any missing piece.",
    src: "/images/app-screens/find.png",
    fallback: "/images/app-screens/check.png",
    tag: "Smart Locator",
  },
  {
    id: "billing",
    title: "Send to Billing",
    subtitle: "Shortlist ornaments for walk-in customers and push them live to the counter POS screen.",
    src: "/images/app-screens/billing.png",
    fallback: "/images/app-screens/check.png",
    tag: "Counter Handoff",
  },
  {
    id: "account",
    title: "Sound & Profile",
    subtitle: "Toggle the scan buzzer sound, run a test beep, and sign out safely when shifts change.",
    src: "/images/app-screens/account.png",
    fallback: "/images/app-screens/check.png",
    tag: "Preferences",
  },
];

const FEATURES = [
  {
    icon: CheckCircle2,
    title: "Plain-English Statuses",
    desc: "No hex codes or jargon — staff immediately see Found, Missing, Wrong Tray, and Already Sold.",
  },
  {
    icon: LocateFixed,
    title: "1-Tap Missing Item Finder",
    desc: "Tap Find Item on any missing ornament to launch the smooth visual proximity meter.",
  },
  {
    icon: Receipt,
    title: "Instant Billing Handoff",
    desc: "Send shortlisted customer ornaments straight to the web POS counter in real time.",
  },
  {
    icon: Smartphone,
    title: "Side-Trigger Support",
    desc: "Built for rugged Android UHF handheld readers (Urovo, Chainway, Zebra) and standard phones.",
  },
  {
    icon: WifiOff,
    title: "Works Inside Vaults",
    desc: "Keep scanning smoothly even in concrete strong rooms with weak Wi-Fi signal.",
  },
  {
    icon: ShieldCheck,
    title: "Admin-Safe Controls",
    desc: "Server address and technical sync options are cleanly hidden behind an admin toggle.",
  },
];

const STEPS = [
  { step: "01", title: "Download the APK", desc: "Tap Download APK below on your Android handheld reader or phone." },
  { step: "02", title: "Install on Device", desc: "Open JewelFront-Mobile.apk and allow installation from this source when prompted." },
  { step: "03", title: "Sign In & Scan", desc: "Open JewelFront, sign in with your showroom account, and pull the trigger to scan." },
];

export default function DownloadAppPage() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [downloadMsg, setDownloadMsg] = useState("");
  const activeShot = SCREENSHOTS[activeIdx];

  const handleDownload = async () => {
    setDownloadMsg("");
    try {
      const check = await fetch("/api/downloads/android", { method: "HEAD", cache: "no-store" });
      if (!check.ok) {
        setDownloadMsg("APK file is not available right now. Please ask your administrator to upload it.");
        return;
      }
      const link = document.createElement("a");
      link.href = "/api/downloads/android";
      link.download = "JewelFront-Mobile.apk";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setDownloadMsg("Download started! Open JewelFront-Mobile.apk on your Android device to install.");
    } catch {
      setDownloadMsg("Unable to start download. Please check your connection.");
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-slate-900">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href="/login" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 via-gold-500 to-gold-700 text-obsidian-900 shadow-gold">
              <Gem className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-semibold leading-tight tracking-tight">JewelFront</div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-gold-600">
                Handheld App
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link href="/login" className="btn-outline text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Login
            </Link>
            <button onClick={() => void handleDownload()} className="btn-primary text-xs">
              <Download className="h-3.5 w-3.5" />
              Download APK
            </button>
          </div>
        </div>
      </header>

      {/* Dark Luxury Hero Section */}
      <section className="relative overflow-hidden bg-obsidian-900 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[460px] w-[460px] rounded-full bg-gold-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-[400px] w-[400px] rounded-full bg-amber-600/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2 backdrop-blur-sm">
              <div className="flex h-8 w-12 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5">
                <img
                  src="/images/android-app-icon.jpg"
                  alt="Android"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="text-xs">
                <div className="font-semibold text-white">Android Handheld Companion</div>
                <div className="text-slate-400">Version 0.1.0 · Free for showroom staff</div>
              </div>
            </div>

            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Check trays in seconds. Find missing pieces{" "}
              <span className="text-gold-300">effortlessly.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              Designed for everyday jewellery showroom staff — simple plain-English screens,
              one-tap scanning, a visual item finder, and instant handoff to your billing counter.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => void handleDownload()}
                className="btn-primary px-6 py-3.5 text-base font-semibold"
              >
                <Download className="h-5 w-5" />
                Download APK (~9.3 MB)
              </button>
              <a
                href="#screenshots"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-medium text-white transition hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4 text-gold-300" />
                Preview Screenshots
              </a>
            </div>

            {downloadMsg && (
              <p className="inline-block rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200">
                {downloadMsg}
              </p>
            )}

            <div className="flex flex-wrap gap-6 pt-3 text-xs text-slate-400">
              <span>• Android 8.0+ (Tested on Android 9 PDA)</span>
              <span>• Urovo / Chainway / Zebra / BLE</span>
              <span>• Direct APK Install</span>
            </div>
          </div>

          {/* Hero Phone Mockup */}
          <div className="flex justify-center lg:col-span-5">
            <div className="relative w-[270px] rounded-[2.6rem] border-[8px] border-slate-800 bg-obsidian-900 p-1.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15">
              <div className="mx-auto mb-1.5 h-1.5 w-16 rounded-full bg-slate-700" />
              <div className="overflow-hidden rounded-[2rem] bg-ivory">
                <img
                  src={activeShot.src}
                  alt={activeShot.title}
                  className="block h-[500px] w-full object-cover object-top"
                />
              </div>
              <div className="mx-auto mt-1.5 h-1 w-20 rounded-full bg-slate-700" />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive App Screenshot Gallery */}
      <section id="screenshots" className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-10 text-center">
          <div className="pill bg-gold-100 text-gold-700">Live App Screenshots</div>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            Simple screens anyone can use on day one
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500">
            Captured directly from our Urovo RFID handheld reader. Click any screen to preview it above.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {SCREENSHOTS.map((shot, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={shot.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`card group overflow-hidden p-3.5 text-left transition hover:-translate-y-1 hover:shadow-elevated ${
                  selected ? "ring-2 ring-gold-400" : ""
                }`}
              >
                <div className="overflow-hidden rounded-[1.5rem] border-[4px] border-obsidian-800 bg-obsidian-900">
                  <img
                    src={shot.src}
                    alt={shot.title}
                    className="block aspect-[9/17] w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="mt-3.5 space-y-1 px-1">
                  <span className="pill bg-gold-50 px-2 py-0 text-[10px] text-gold-700">
                    {shot.tag}
                  </span>
                  <div className="text-sm font-semibold text-slate-900">{shot.title}</div>
                  <p className="text-xs leading-relaxed text-slate-500">{shot.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Feature Grid */}
      <section className="border-y border-stone-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="mb-10 max-w-xl">
            <div className="pill bg-emerald-50 text-emerald-700">Why Showrooms Love It</div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
              Built for real showroom speed
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-stone-200/80 bg-ivory/60 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Install Guide */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
            Install in 3 easy steps
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.step} className="card p-6">
              <div className="text-3xl font-bold tabular-nums text-gold-500">{s.step}</div>
              <h3 className="mt-3 text-base font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-gradient-to-br from-obsidian-900 via-obsidian-800 to-[#1E2433] p-8 text-white shadow-elevated">
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">Ready to install on your handheld reader?</h3>
            <p className="mt-1 text-sm text-slate-300">
              Download JewelFront Handheld v0.1.0 and start scanning trays today.
            </p>
          </div>
          <button
            onClick={() => void handleDownload()}
            className="btn-primary px-6 py-3.5 text-sm font-semibold"
          >
            <Download className="h-4 w-4" />
            Download JewelFront-Mobile.apk
          </button>
        </div>
      </section>
    </div>
  );
}
