'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AutoRickshawIcon,
  BellIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  ParentsIcon,
  ShieldIcon,
  TrackingIcon,
} from '@/components/Icons';
import { ScrollJourneyStage } from '@/components/ScrollJourneyStage';

export default function LandingPage() {
  const [heroImgError, setHeroImgError] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  function handleCopyReferral() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('KIDT-SAFE500').catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2200);
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Sticky Navi-Themed Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/kid-t-logo.svg"
              alt="Kid T logo"
              className="h-9 w-9 rounded-xl shadow-sm"
            />
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-[#26043A]">
                Kid T
              </span>
              <span className="block text-[10px] font-semibold tracking-wide text-[#059669]">
                TRUST • TRACKING • TRANSPORT
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a
              href="#how-it-works"
              className="transition hover:text-[#26043A]"
            >
              How It Works
            </a>
            <a href="#safety" className="transition hover:text-[#26043A]">
              Safety
            </a>
            <a href="#refer-earn" className="transition hover:text-[#26043A]">
              Refer &amp; Earn
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="http://127.0.0.1:8081"
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-full border border-[#E5E7EB] bg-[#E6FBF0] px-3.5 py-2 text-xs font-bold text-[#059669] transition hover:bg-[#d2f7e4] sm:inline-flex"
            >
              Parent App
            </a>
            <a
              href="http://127.0.0.1:8082"
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-bold text-[#26043A] transition hover:bg-[#F3E8FF] lg:inline-flex"
            >
              Driver App
            </a>
            <Link
              href="/panel"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-4 py-2 text-xs font-bold text-white shadow-plum transition hover:bg-[#380954]"
            >
              Operations Panel
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FAF7FD] via-white to-white pb-16 pt-12 sm:pb-24 sm:pt-20">
        {/* Soft decorative Navi aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#E6FBF0] opacity-70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-32 h-72 w-72 rounded-full bg-[#F3E8FF] opacity-80 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#A855F7]/30 bg-[#F3E8FF] px-3.5 py-1.5 text-xs font-bold text-[#26043A]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
              Built Exclusively for Parents &amp; Verified Auto Drivers
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#26043A] sm:text-5xl sm:leading-[1.12]">
              Safe Auto Rides for Your Child.{' '}
              <span className="text-[#00C853]">Live Tracking.</span> Verified
              Handover.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              Connect with verified neighborhood auto-rickshaw drivers for
              worry-free daily child rides. Get a 2-minute arrival countdown,
              dual 4-digit OTP pickup &amp; drop-off handovers, and honest
              active-only live GPS tracking.
            </p>

            {/* Deep Plum Navi Pill CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-full bg-[#26043A] px-6 py-3.5 text-sm font-bold text-white shadow-plum transition hover:bg-[#380954]"
              >
                Watch Interactive Ride Flow ↓
              </a>
              <Link
                href="/panel"
                className="inline-flex items-center gap-2 rounded-full border border-[#26043A]/20 bg-white px-6 py-3.5 text-sm font-bold text-[#26043A] shadow-card transition hover:border-[#26043A] hover:bg-[#F3E8FF]"
              >
                Operations Panel →
              </Link>
            </div>

            {/* Quick Navi Soft Mint Circle Highlights */}
            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#E5E7EB] pt-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                  <BellIcon className="h-4 w-4" />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-[#26043A]">2-Min Alert</p>
                  <p className="text-slate-500">Zero wait</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                  <ShieldIcon className="h-4 w-4" />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-[#26043A]">4-Digit OTP</p>
                  <p className="text-slate-500">Both ends</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                  <TrackingIcon className="h-4 w-4" />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-[#26043A]">Live GPS</p>
                  <p className="text-slate-500">Active-only</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right 3D Auto Showcase Card */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card-hover sm:p-8">
              {/* Top Floating Status Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-3 py-1 text-xs font-bold text-[#059669]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                  Live Auto • KA-01-AU-1024
                </span>
                <span className="rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-bold text-[#26043A]">
                  Driver KYC Verified ✓
                </span>
              </div>

              {/* 3D Auto Visual */}
              <div className="relative my-6 flex items-center justify-center rounded-2xl bg-gradient-to-b from-[#FAF8FD] to-[#E6FBF0]/45 px-6 py-8">
                {/* Subtle mint route glow under auto */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-6 h-5 w-3/4 rounded-full bg-[#00C853]/25 blur-md"
                />
                {!heroImgError ? (
                  <img
                    src="/auto-3d.png"
                    alt="Kid T 3D Auto Rickshaw"
                    onError={() => setHeroImgError(true)}
                    className="relative z-10 h-56 w-auto object-contain drop-shadow-[0_18px_22px_rgba(38,4,58,0.18)] mix-blend-multiply sm:h-64"
                  />
                ) : (
                  <div className="relative z-10 flex h-44 w-56 flex-col items-center justify-center rounded-3xl border-2 border-[#26043A] bg-[#FACC15] text-[#26043A] shadow-md">
                    <AutoRickshawIcon className="h-16 w-16" />
                    <span className="mt-2 text-xs font-extrabold">
                      Kid T Verified Auto
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom Mini Telemetry Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-3 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Stop ETA
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold text-[#26043A]">
                    02:00
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-3 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Pickup OTP
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold text-[#059669]">
                    4829
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-3 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    GPS Status
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#00C853]">
                    Live ●
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fixed-Viewport Scroll-Telling Section (5 Steps) */}
      <ScrollJourneyStage />

      {/* Safety & Privacy Architecture Section */}
      <section
        id="safety"
        className="border-t border-[#E5E7EB] bg-white py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-3.5 py-1 text-xs font-bold text-[#059669]">
              Safety-First Architecture
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#26043A]">
              Designed Around Parent Peace of Mind
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every auto ride is protected by strict parent-child authorization,
              verified auto drivers, and privacy-respecting active-only GPS.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Verified Auto Drivers',
                body: 'Every auto driver passes license, identity, and vehicle approval checks before accepting a single child ride.',
                Icon: AutoRickshawIcon,
              },
              {
                title: 'Dual 4-Digit OTP',
                body: 'Separate Pickup OTP and Handover OTP codes confirm your child boards and is handed over safely.',
                Icon: CheckCircleIcon,
              },
              {
                title: 'Honest Live / Stale GPS',
                body: 'Real-time map tracking streams only during active rides and transparently flags stale signals—never faking movement.',
                Icon: TrackingIcon,
              },
              {
                title: 'Encrypted Child Records',
                body: 'Child names and parent links are encrypted at rest with strict role-based access for authorized parents only.',
                Icon: ParentsIcon,
              },
            ].map(({ title, body, Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#26043A]">
                  {title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Refer & Earn Subscription Points Showcase (Navi Lavender + Gold Coins) */}
      <section id="refer-earn" className="bg-[#F8F9FB] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-[#A855F7]/40 bg-gradient-to-br from-[#F3E8FF] via-[#EDE9FE] to-white p-8 shadow-card-hover sm:p-12">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Left Promo Copy */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3.5 py-1 text-xs font-extrabold text-amber-800">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#FACC15] to-[#F59E0B] text-[11px] text-[#26043A] shadow-sm">
                    ★
                  </span>
                  Refer &amp; Earn Subscription Points
                </div>

                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl">
                  Invite Fellow Parents.{' '}
                  <span className="text-[#059669]">Earn +500 Points</span>{' '}
                  Automatically.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-700">
                  Love Kid T’s safe auto rides? Share your personal referral
                  code with neighbors and friends. The moment their monthly
                  subscription activates, gold reward points drop straight into
                  your Parent App wallet.
                </p>

                {/* 3-Step Flow */}
                <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      step: '1',
                      title: 'Share your code',
                      desc: 'Send your unique code to another parent.',
                    },
                    {
                      step: '2',
                      title: "Wait for friend's subscription",
                      desc: 'They activate their monthly auto-ride plan.',
                    },
                    {
                      step: '3',
                      title: 'Earn +500 Points automatically',
                      desc: 'Redeem gold points on your next renewal.',
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-[#A855F7]/25 bg-white/90 p-4 shadow-card"
                    >
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#26043A] font-mono text-xs font-bold text-white">
                        {item.step}
                      </span>
                      <p className="mt-2.5 text-xs font-extrabold text-[#26043A]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Interactive Referral Wallet Card */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-[#A855F7]/35 bg-white p-6 shadow-card-hover">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Parent Reward Wallet
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FACC15] to-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#26043A] shadow-sm">
                      <span>🪙</span>
                      +500 Pts / Referral
                    </span>
                  </div>

                  <div className="mt-5 rounded-2xl bg-[#26043A] p-5 text-white">
                    <p className="text-[11px] font-medium text-purple-200">
                      Your Sample Referral Code
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <span className="font-mono text-2xl font-extrabold tracking-wider text-[#FACC15]">
                        KIDT-SAFE500
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyReferral}
                        className="rounded-full bg-[#00C853] px-4 py-1.5 text-xs font-bold text-white shadow-mint transition hover:bg-[#10B981]"
                      >
                        {copiedCode ? 'Copied ✓' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] px-4 py-3 text-xs">
                    <span className="font-semibold text-slate-600">
                      Auto-Applied Discount
                    </span>
                    <span className="font-extrabold text-[#059669]">
                      1 Point = ₹1 off Subscription
                    </span>
                  </div>

                  <a
                    href="http://127.0.0.1:8081"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#26043A] py-3 text-xs font-bold text-white shadow-plum transition hover:bg-[#380954]"
                  >
                    Open Parent App to Refer Friends
                    <ExternalLinkIcon className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Navi Footer */}
      <footer className="border-t border-[#E5E7EB] bg-[#26043A] py-12 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/kid-t-logo.svg"
              alt="Kid T logo"
              className="h-10 w-10 rounded-xl"
            />
            <div>
              <p className="text-base font-extrabold tracking-tight text-white">
                Kid T
              </p>
              <p className="text-xs text-purple-200/80">
                Safe Auto Rides for Parents &amp; Verified Auto Drivers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <Link
              href="/panel"
              className="rounded-full bg-[#00C853] px-4 py-2 text-white transition hover:bg-[#10B981]"
            >
              Operations Panel
            </Link>
            <a
              href="http://127.0.0.1:8081"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-white/20 px-4 py-2 text-purple-100 transition hover:bg-white/10"
            >
              Parent App
            </a>
            <a
              href="http://127.0.0.1:8082"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-white/20 px-4 py-2 text-purple-100 transition hover:bg-white/10"
            >
              Driver App
            </a>
            <a
              href="http://127.0.0.1:3000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-white/20 px-4 py-2 text-purple-100 transition hover:bg-white/10"
            >
              Swagger API Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
