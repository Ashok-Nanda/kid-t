'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AutoRickshawIcon,
  BellIcon,
  CheckCircleIcon,
  TrackingIcon,
} from '@/components/Icons';
import { GooglePlayBadge } from '@/components/GooglePlayBadge';
import { ScrollJourneyStage } from '@/components/ScrollJourneyStage';
import { ScrollReveal } from '@/components/ScrollReveal';
import { SetupPhonePreview } from '@/components/SetupPhonePreview';
import {
  LANDING_TRANSLATIONS,
  LANG_OPTIONS,
  type LandingLang,
} from '@/lib/landingTranslations';

type SetupRole = 'parent' | 'driver';

export default function LandingPage() {
  const [lang, setLang] = useState<LandingLang>('en');
  const [setupRole, setSetupRole] = useState<SetupRole>('parent');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [childCount, setChildCount] = useState<number>(1);
  const [driverKidsCount, setDriverKidsCount] = useState<number>(10);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showPromoBanner, setShowPromoBanner] = useState(true);
  const [promoSecondsLeft, setPromoSecondsLeft] = useState(3);

  useEffect(() => {
    if (!showPromoBanner) return;
    if (promoSecondsLeft <= 0) {
      setShowPromoBanner(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPromoSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [showPromoBanner, promoSecondsLeft]);

  const t = LANDING_TRANSLATIONS[lang];
  const activeSteps =
    setupRole === 'parent' ? t.setup.parentSteps : t.setup.driverSteps;
  const monthlyTotal = childCount * 29;
  const driverMonthlyReward = driverKidsCount * 11;

  function handleRoleChange(nextRole: SetupRole) {
    setSetupRole(nextRole);
    setActiveStepIdx(0);
  }

  function handleCopyReferral() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('KIDT-FREE6').catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2200);
  }

  const safetyCardsMeta = [
    {
      Icon: CheckCircleIcon,
      num: '01',
      chip: 'ID Scan Proof',
      dotCls: 'bg-[#16A34A]',
      footer: 'Instant timestamp & GPS coordinates',
    },
    {
      Icon: BellIcon,
      num: '02',
      chip: '02:00 → 00:00',
      dotCls: 'bg-[#D97706]',
      footer: 'Automated alert before arrival',
    },
    {
      Icon: TrackingIcon,
      num: '03',
      chip: 'Active-Ride GPS',
      dotCls: 'bg-[#26043A]',
      footer: 'Live speed (km/h) · Zero idle tracking',
    },
    {
      Icon: AutoRickshawIcon,
      num: '04',
      chip: 'Verified Roster',
      dotCls: 'bg-[#16A34A]',
      footer: 'AES-256 encrypted parent-driver link',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Sticky Navi-Themed Top Navbar with Larger Kid T Icon & Multi-Language Switcher */}
      <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
            <img
              src="/kid-t-icon.png"
              alt="Kid T icon"
              className="h-11 w-11 shrink-0 rounded-2xl bg-[#FAF7FD] object-contain p-1 shadow-sm transition-transform duration-300 group-hover:scale-105 sm:h-12 sm:w-12"
            />
            <div className="min-w-0 leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-[#26043A] sm:text-xl">
                Kid T
              </span>
              <span className="block truncate text-[10px] font-bold tracking-wide text-[#059669] sm:text-[11px]">
                {t.tagline}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-5 text-xs font-semibold text-slate-600 lg:flex xl:text-sm">
            <a href="#how-it-works" className="transition hover:text-[#26043A]">
              {t.nav.rideStory}
            </a>
            <a href="#one-time-setup" className="transition hover:text-[#26043A]">
              {t.nav.setup}
            </a>
            <a href="#pricing" className="transition hover:text-[#26043A]">
              {t.nav.pricing}
            </a>
            <a href="#refer-earn" className="transition hover:text-[#26043A]">
              {t.nav.refer}
            </a>
            <a href="#policies" className="transition hover:text-[#26043A]">
              {t.nav.policies}
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Multi-Language Switcher Pill */}
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex items-center rounded-full border border-[#26043A]/15 bg-[#FAF7FD] p-0.5"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  title={opt.native}
                  onClick={() => setLang(opt.code)}
                  className={`rounded-full px-2 py-1 text-[10px] font-extrabold transition sm:px-2.5 sm:text-[11px] ${
                    lang === opt.code
                      ? 'bg-[#26043A] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#26043A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Spatial Three.js WebGL 3D Scroll-Driven Landing Experience (Untouched) */}
      <ScrollJourneyStage />

      {/* GiftThem-Style Smooth Infinite Trust & Feature Marquee Strip */}
      <div className="overflow-hidden border-y border-[#26043A]/10 bg-[#26043A] py-3.5 text-white">
        <div className="animate-kidt-marquee flex items-center gap-8">
          {[...t.marquee, ...t.marquee].map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex shrink-0 items-center gap-3 text-xs font-bold tracking-wide text-purple-100 sm:text-sm"
            >
              <span className="h-2 w-2 rounded-full bg-[#00C853]" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Dedicated Parent Value Section: Less Than ₹1 a Day + Parent App Services & Features */}
      <section
        id="parent-safety-services"
        className="relative overflow-hidden bg-gradient-to-b from-[#FAF7FD] via-white to-[#F8F9FB] py-16 sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 top-12 h-72 w-72 rounded-full bg-[#E6FBF0] opacity-70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-28 bottom-12 h-72 w-72 rounded-full bg-[#F3E8FF] opacity-70 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-3xl border-2 border-[#00C853]/35 bg-gradient-to-br from-[#26043A] via-[#340950] to-[#1D032D] p-7 text-center text-white shadow-plum sm:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-[#00C853]/20 blur-3xl"
              />
              <span className="relative inline-flex items-center gap-2 rounded-full border border-[#00C853]/50 bg-[#00C853]/20 px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#6EE7B7]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                PARENT SAFETY PROMISE · ₹29 / MONTH
              </span>
              <h2 className="relative mx-auto mt-5 max-w-3xl text-3xl font-black tracking-tight sm:text-5xl sm:leading-[1.12]">
                <span className="text-[#FACC15]">Less than ₹1 a day</span> to monitor your child’s safety.
              </h2>
              <p className="relative mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-purple-100 sm:text-base">
                Just ₹29/month per child (₹0.97/day) — peace of mind on every morning pickup and afternoon drop with your trusted regular Auto Driver.
              </p>
              <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
                <GooglePlayBadge
                  href="https://play.google.com/store/apps/details?id=com.kidt.parent"
                  appLabel={t.nav.parentApp}
                />
                <GooglePlayBadge
                  href="https://play.google.com/store/apps/details?id=com.kidt.driver"
                  appLabel={t.nav.driverApp}
                />
                <a
                  href="#pricing"
                  className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20 sm:text-sm"
                >
                  See Pricing (₹29/mo)
                </a>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={90}>
            <div className="mt-12 text-center">
              <span className="inline-flex rounded-full bg-[#F3E8FF] px-3.5 py-1 text-xs font-extrabold text-[#26043A]">
                Parent App Services &amp; Features
              </span>
              <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[#26043A] sm:text-3xl">
                Everything Parents Get in One Simple App
              </h3>
            </div>
          </ScrollReveal>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                badge: 'LIVE TRACKING',
                title: 'Live Auto Tracking & Speed',
                body: 'Track your child’s auto on Google Maps in real time along with live driving speed (km/h) strictly during active rides.',
                accent: 'bg-[#E6FBF0] text-[#059669]',
              },
              {
                badge: '2-MIN ALERT',
                title: '2-Minute Arrival Countdown',
                body: 'Get an automatic 02:00 → 00:00 countdown before the auto reaches your stop so your child never waits outside alone.',
                accent: 'bg-amber-50 text-amber-700',
              },
              {
                badge: 'ID VERIFIED',
                title: 'Student ID Card Scan Proof',
                body: 'Instant alert with exact timestamp and GPS location every time your child’s Student ID Card is scanned at pickup or drop.',
                accent: 'bg-[#F3E8FF] text-[#26043A]',
              },
              {
                badge: 'ZERO BOOKING',
                title: 'One-Time Trusted Driver Link',
                body: 'Link once using your regular Auto Driver’s mobile number and pick your stop. Never book daily rides again.',
                accent: 'bg-[#E6FBF0] text-[#059669]',
              },
              {
                badge: 'INSTANT PUSH',
                title: 'Trip Start, Pickup & Drop Alerts',
                body: 'Receive clear, privacy-safe notifications the moment the ride starts, approaches your stop, boards, and drops off safely.',
                accent: 'bg-[#F3E8FF] text-[#26043A]',
              },
              {
                badge: 'REWARDS',
                title: 'Refer & Earn Free Months',
                body: 'Invite up to 6 fellow parents. Every subscribed referral gives you 1 full month free on your child’s safety plan.',
                accent: 'bg-amber-50 text-amber-700',
              },
            ].map((item, idx) => (
              <ScrollReveal key={item.title} delayMs={idx * 65}>
                <div className="h-full rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-[#26043A]/20 hover:shadow-card-hover">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wider ${item.accent}`}
                  >
                    {item.badge}
                  </span>
                  <h4 className="mt-4 text-base font-extrabold text-[#26043A]">
                    {item.title}
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {item.body}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 1: Interactive Setup Guide Inside Mobile Phone Preview */}
      <section
        id="one-time-setup"
        className="relative overflow-hidden bg-gradient-to-b from-white via-[#FAF7FD] to-white py-16 sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-[#F3E8FF] opacity-60 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 bottom-16 h-72 w-72 rounded-full bg-[#E6FBF0] opacity-60 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#A855F7]/30 bg-[#F3E8FF] px-4 py-1.5 text-xs font-extrabold text-[#26043A]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                  {t.setup.badge}
                </span>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl lg:leading-[1.15]">
                  {t.setup.headingPrefix}
                  <span className="text-[#00C853]">{t.setup.headingParent}</span>
                  {t.setup.headingAnd}
                  <span className="text-[#7C3AED]">{t.setup.headingDriver}</span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {t.setup.subtext}
                </p>
              </div>

              {/* Interactive Role Switcher */}
              <div className="inline-flex w-full rounded-full border border-[#26043A]/12 bg-white p-1.5 shadow-card sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleRoleChange('parent')}
                  className={`flex-1 rounded-full px-5 py-2.5 text-xs font-extrabold transition-all duration-300 sm:flex-none sm:px-6 sm:text-sm ${
                    setupRole === 'parent'
                      ? 'bg-[#26043A] text-white shadow-plum'
                      : 'text-slate-600 hover:text-[#26043A]'
                  }`}
                >
                  {t.setup.tabParent}
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange('driver')}
                  className={`flex-1 rounded-full px-5 py-2.5 text-xs font-extrabold transition-all duration-300 sm:flex-none sm:px-6 sm:text-sm ${
                    setupRole === 'driver'
                      ? 'bg-[#00C853] text-white shadow-mint'
                      : 'text-slate-600 hover:text-[#26043A]'
                  }`}
                >
                  {t.setup.tabDriver}
                </button>
              </div>
            </div>
          </ScrollReveal>

          {/* Interactive 2-Column Layout: Clickable Steps on Left + Live Mobile Phone Preview on Right */}
          <div className="mt-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: 4 Interactive Clickable Step Cards */}
            <div className="space-y-3.5 lg:col-span-7">
              {activeSteps.map((item, idx) => {
                const isSelected = activeStepIdx === idx;
                return (
                  <ScrollReveal key={`${setupRole}-${item.step}`} delayMs={idx * 70}>
                    <button
                      type="button"
                      onClick={() => setActiveStepIdx(idx)}
                      className={`group flex w-full items-start gap-4 rounded-3xl border p-5 text-left transition-all duration-300 ${
                        isSelected
                          ? setupRole === 'parent'
                            ? 'border-[#26043A] bg-white shadow-card-hover ring-2 ring-[#26043A]/10'
                            : 'border-[#00C853] bg-white shadow-card-hover ring-2 ring-[#00C853]/15'
                          : 'border-[#E5E7EB] bg-white/80 hover:-translate-y-0.5 hover:border-[#26043A]/30 hover:bg-white hover:shadow-card'
                      }`}
                    >
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-mono text-sm font-extrabold transition-transform duration-300 ${
                          isSelected
                            ? setupRole === 'parent'
                              ? 'scale-105 bg-[#26043A] text-white shadow-plum'
                              : 'scale-105 bg-[#00C853] text-white shadow-mint'
                            : 'bg-[#F3E8FF] text-[#26043A]'
                        }`}
                      >
                        {item.step}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-[#26043A] sm:text-base">
                            {item.title}
                          </h3>
                          <span className="rounded-full bg-[#E6FBF0] px-2.5 py-0.5 text-[10px] font-extrabold text-[#059669]">
                            {item.badge}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                          {item.body}
                        </p>
                      </div>
                    </button>
                  </ScrollReveal>
                );
              })}
            </div>

            {/* Right: Live Mobile Phone Screen Mockup */}
            <ScrollReveal delayMs={120} className="lg:col-span-5">
              <SetupPhonePreview
                role={setupRole}
                stepIndex={activeStepIdx}
                onSelectStep={setActiveStepIdx}
              />
            </ScrollReveal>
          </div>

          {/* Interactive Role CTA Banner */}
          <ScrollReveal delayMs={160}>
            <div className="mt-12 rounded-3xl border border-[#00C853]/30 bg-gradient-to-r from-[#26043A] via-[#340950] to-[#26043A] p-6 text-white shadow-plum sm:p-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#00C853]/20 px-3.5 py-1 text-xs font-bold text-[#6EE7B7]">
                    <span className="h-2 w-2 animate-ping rounded-full bg-[#00C853]" />
                    {t.setup.bannerBadge}
                  </span>
                  <h3 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">
                    {t.setup.bannerTitle}
                  </h3>
                  <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                    {t.setup.bannerBody}
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Section 2: Safety & Transparency Pillars */}
      <section
        id="safety"
        className="border-t border-[#E8E8E4] bg-[#F7F7F5] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-4 border-b border-[#E8E8E4] pb-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E4] bg-white px-3 py-1 text-[11px] font-semibold text-[#111315]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                  {t.tagline}
                </span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#111315] sm:text-4xl">
                  {t.safety.heading}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#5C626B]">
                {t.safety.subtext}
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
            {t.safety.cards.map((card, idx) => {
              const meta = safetyCardsMeta[idx];
              const Icon = meta.Icon;
              return (
                <ScrollReveal key={card.title} delayMs={idx * 75}>
                  <div className="group flex h-full flex-col justify-between rounded-2xl border border-[#E8E8E4] bg-white p-6 transition hover:border-[#26043A]/35">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E8E4] bg-[#F7F7F5] text-[#111315] transition group-hover:border-[#26043A]/20 group-hover:bg-[#F4EEF8] group-hover:text-[#26043A]">
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#8C939D] tabular-nums">
                            {meta.num}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E4] bg-[#F7F7F5] px-2.5 py-0.5 text-[11px] font-medium text-[#111315] tabular-nums">
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotCls}`} />
                          {meta.chip}
                        </span>
                      </div>

                      <h3 className="mt-5 text-[17px] font-bold tracking-tight text-[#111315]">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-[#5C626B]">
                        {card.body}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#E8E8E4] pt-3.5 text-[11.5px] font-medium text-[#5C626B]">
                      <span>{meta.footer}</span>
                      <span className="text-[#26043A] opacity-70 transition group-hover:translate-x-0.5 group-hover:opacity-100">
                        Verified
                      </span>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Transparent Pricing (₹29/mo Parent) & Driver Reward (₹11/child) */}
      <section
        id="pricing"
        className="relative overflow-hidden border-t border-[#E5E7EB] bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#00C853]/30 bg-[#E6FBF0] px-4 py-1.5 text-xs font-extrabold text-[#059669]">
                {t.pricing.badge}
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl">
                {t.pricing.heading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {t.pricing.subtext}
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            {/* Parent Monthly Plan Card (₹29 / month per child) */}
            <ScrollReveal delayMs={80} className="lg:col-span-7">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#00C853] bg-gradient-to-br from-[#26043A] via-[#2F0747] to-[#1D032D] p-7 text-white shadow-plum sm:p-9">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#00C853]/20 blur-3xl"
                />

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00C853] px-3.5 py-1 text-xs font-extrabold text-white shadow-mint">
                      {t.pricing.parentPlanBadge}
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-purple-100">
                      {t.pricing.lessThanRupee}
                    </span>
                  </div>

                  {/* Interactive Child Count Calculator */}
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-6">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-5xl font-black tracking-tight text-white sm:text-6xl">
                          ₹{monthlyTotal}
                        </span>
                        <span className="text-sm font-bold text-purple-200">
                          {t.pricing.perMonth}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#6EE7B7]">
                        {t.pricing.perChildNote} · {childCount}{' '}
                        {childCount === 1 ? 'Child' : 'Children'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 p-1">
                      {[1, 2, 3, 4].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setChildCount(count)}
                          className={`h-8 w-9 rounded-full text-xs font-extrabold transition ${
                            childCount === count
                              ? 'bg-[#00C853] text-white shadow-mint'
                              : 'text-purple-100 hover:bg-white/10'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Included Features */}
                  <ul className="mt-6 grid grid-cols-1 gap-3 text-xs font-medium text-purple-100 sm:grid-cols-2 sm:text-sm">
                    {t.pricing.parentFeatures.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00C853]/25 text-[11px] font-bold text-[#6EE7B7]">
                          ✓
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 border-t border-white/15 pt-4">
                  <p className="text-center text-xs font-bold text-[#6EE7B7]">
                    {childCount} {childCount === 1 ? 'child' : 'children'} · ₹{monthlyTotal}/month
                  </p>
                  <p className="mt-1.5 text-center text-[11px] text-purple-200/85">
                    {t.pricing.fareNote}
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Auto Driver ₹11/Child Earning Card + Payment Methods */}
            <ScrollReveal delayMs={160} className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between gap-5">
                {/* Auto Driver ₹11/Child Monthly Reward Card */}
                <div className="rounded-3xl border border-[#00C853]/40 bg-gradient-to-br from-[#E6FBF0] via-white to-[#FAF7FD] p-6 shadow-card transition hover:-translate-y-1 hover:shadow-card-hover sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#26043A] px-3 py-1 text-xs font-extrabold text-white">
                      {t.pricing.driverBadge}
                    </span>
                    <span className="rounded-full bg-[#00C853]/15 px-3 py-1 text-xs font-extrabold text-[#059669]">
                      {t.pricing.driverFreeBadge}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl font-black text-[#26043A]">
                          {t.pricing.driverEarnTitle}
                        </span>
                        <span className="text-xs font-bold text-[#059669]">
                          {t.pricing.driverEarnSub}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-extrabold text-[#059669]">
                        {driverKidsCount} children × ₹11 = ₹{driverMonthlyReward}/month extra UPI bonus
                      </p>
                    </div>

                    <div className="flex items-center gap-1 rounded-full border border-[#00C853]/30 bg-white p-1">
                      {[5, 10, 15, 20].map((kids) => (
                        <button
                          key={kids}
                          type="button"
                          onClick={() => setDriverKidsCount(kids)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                            driverKidsCount === kids
                              ? 'bg-[#00C853] text-white'
                              : 'text-slate-600 hover:text-[#26043A]'
                          }`}
                        >
                          {kids}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {t.pricing.driverBody}
                  </p>
                </div>

                {/* Payment Details & Methods Box */}
                <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card sm:p-7">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#26043A]">
                    {t.pricing.paymentTitle}
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {[
                      'UPI AutoPay',
                      'PhonePe',
                      'Google Pay',
                      'Paytm',
                      'BHIM UPI',
                      'Debit / Credit Card',
                    ].map((method) => (
                      <span
                        key={method}
                        className="rounded-full border border-[#E5E7EB] bg-[#F8F9FB] px-3 py-1.5 text-xs font-bold text-slate-700"
                      >
                        {method}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-slate-600">
                    <p className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{t.pricing.billingCycle}</span>
                      <span className="font-bold text-[#26043A]">
                        {t.pricing.billingValue}
                      </span>
                    </p>
                    <p className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{t.pricing.driverPayout}</span>
                      <span className="font-bold text-[#059669]">
                        {t.pricing.driverPayoutValue}
                      </span>
                    </p>
                    <p className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{t.pricing.referralBenefit}</span>
                      <span className="font-bold text-[#26043A]">
                        {t.pricing.referralBenefitValue}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Section 4: Refer & Earn (Max 6 Referrals · 1 Month Free Each) */}
      <section
        id="refer-earn"
        className="border-t border-[#E5E7EB] bg-[#FAF7FD] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-3xl border border-[#A855F7]/40 bg-gradient-to-br from-[#F3E8FF] via-[#EDE9FE] to-white p-6 shadow-card-hover sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
                {/* Left Promo Copy */}
                <div className="lg:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3.5 py-1 text-xs font-extrabold text-amber-800">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#FACC15] to-[#F59E0B] text-[11px] text-[#26043A] shadow-sm">
                      ★
                    </span>
                    {t.refer.badge}
                  </div>

                  <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl">
                    {t.refer.headingPrefix}
                    <span className="text-[#059669]">{t.refer.headingHighlight}</span>
                    {t.refer.headingSuffix}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-700">
                    {t.refer.subtext}
                  </p>

                  {/* 3-Step Flow */}
                  <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {t.refer.steps.map((item) => (
                      <div
                        key={item.step}
                        className="rounded-2xl border border-[#A855F7]/25 bg-white/95 p-4 shadow-card transition hover:-translate-y-1"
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

                {/* Right Floating Interactive 6-Slot Referral Tracker Card */}
                <div className="lg:col-span-5">
                  <div className="animate-kidt-float rounded-3xl border border-[#A855F7]/35 bg-white p-6 shadow-card-hover">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        {t.refer.walletTitle}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FACC15] to-[#F59E0B] px-3 py-1 text-[11px] font-extrabold text-[#26043A] shadow-sm">
                        🎁 {t.refer.maxPill}
                      </span>
                    </div>

                    <div className="mt-5 rounded-2xl bg-[#26043A] p-4 text-white sm:p-5">
                      <p className="text-[11px] font-medium text-purple-200">
                        {t.refer.codeLabel}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2.5">
                        <span className="truncate font-mono text-xl font-extrabold tracking-wider text-[#FACC15] sm:text-2xl">
                          KIDT-FREE6
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyReferral}
                          className="inline-flex min-h-[40px] shrink-0 items-center rounded-full bg-[#00C853] px-4 py-1.5 text-xs font-bold text-white shadow-mint transition hover:bg-[#10B981]"
                        >
                          {copiedCode ? t.refer.copied : t.refer.copy}
                        </button>
                      </div>
                    </div>

                    {/* Visual 6-Slot Free Month Tracker */}
                    <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-3.5">
                      <p className="text-[11px] font-bold text-slate-600">
                        {t.refer.trackerLabel}
                      </p>
                      <div className="mt-2.5 grid grid-cols-6 gap-1.5">
                        {[1, 2, 3, 4, 5, 6].map((slot) => (
                          <div
                            key={slot}
                            className={`flex flex-col items-center justify-center rounded-xl border py-2 text-center ${
                              slot <= 2
                                ? 'border-[#00C853] bg-[#E6FBF0] text-[#059669]'
                                : 'border-[#E5E7EB] bg-white text-slate-400'
                            }`}
                          >
                            <span className="font-mono text-[11px] font-black">
                              {slot <= 2 ? '✓' : slot}
                            </span>
                            <span className="text-[8px] font-extrabold uppercase">
                              1 Mo
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Section 5: Upgraded Rich Multi-Column Footer with Full Policies */}
      <footer
        id="policies"
        className="border-t border-white/10 bg-[#26043A] pt-16 pb-10 text-white"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column with Larger Prominent Kid T Icon */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3.5">
                <img
                  src="/kid-t-icon.png"
                  alt="Kid T icon"
                  className="h-14 w-14 rounded-2xl bg-white/10 object-contain p-1.5 shadow-sm"
                />
                <div>
                  <p className="text-xl font-extrabold tracking-tight text-white">
                    Kid T
                  </p>
                  <p className="text-xs font-bold tracking-wide text-[#00C853]">
                    {t.tagline}
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-xs text-xs leading-relaxed text-purple-200/85">
                {t.footer.about}
              </p>
              <div className="mt-4 space-y-1.5 text-xs font-semibold text-purple-100/90">
                <p>
                  <a
                    href="mailto:kidt.support@gmail.com"
                    className="transition hover:text-[#6EE7B7] hover:underline"
                  >
                    kidt.support@gmail.com
                  </a>
                </p>
                <p>
                  <a
                    href="tel:+917680980647"
                    className="transition hover:text-[#6EE7B7] hover:underline"
                  >
                    +91 7680980647
                  </a>
                </p>
                <p>
                  <a
                    href="https://kidt.in"
                    target="_blank"
                    rel="noreferrer"
                    className="transition hover:text-[#6EE7B7] hover:underline"
                  >
                    kidt.in
                  </a>
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      lang === opt.code
                        ? 'bg-[#00C853] text-white'
                        : 'border border-white/15 bg-white/5 text-purple-200 hover:bg-white/10'
                    }`}
                  >
                    {opt.native}
                  </button>
                ))}
              </div>
            </div>

            {/* Product & Navigation */}
            <div className="lg:col-span-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                {t.footer.explore}
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-purple-100/85">
                <li>
                  <a href="#how-it-works" className="transition hover:text-white">
                    {t.nav.rideStory}
                  </a>
                </li>
                <li>
                  <a
                    href="#one-time-setup"
                    onClick={() => handleRoleChange('parent')}
                    className="transition hover:text-white"
                  >
                    {t.setup.tabParent}
                  </a>
                </li>
                <li>
                  <a
                    href="#one-time-setup"
                    onClick={() => handleRoleChange('driver')}
                    className="transition hover:text-white"
                  >
                    {t.setup.tabDriver}
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="transition hover:text-white">
                    {t.nav.pricing}
                  </a>
                </li>
                <li>
                  <a href="#refer-earn" className="transition hover:text-white">
                    {t.nav.refer}
                  </a>
                </li>
              </ul>
            </div>

            {/* Applications */}
            <div className="lg:col-span-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                {t.footer.apps}
              </h4>
              <div className="mt-4 flex flex-col gap-3">
                <GooglePlayBadge
                  href="https://play.google.com/store/apps/details?id=com.kidt.parent"
                  appLabel={t.nav.parentApp}
                  size="sm"
                />
                <GooglePlayBadge
                  href="https://play.google.com/store/apps/details?id=com.kidt.driver"
                  appLabel={t.nav.driverApp}
                  size="sm"
                />
              </div>
            </div>

            {/* Policies & Legal */}
            <div className="lg:col-span-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                {t.footer.policiesTitle}
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-purple-100/85">
                <li>
                  <Link
                    href="/privacy-policy"
                    className="transition hover:text-white hover:underline"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/payment-policy"
                    className="transition hover:text-white hover:underline"
                  >
                    Payment Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/refund-policy"
                    className="transition hover:text-white hover:underline"
                  >
                    Refund &amp; Cancellation Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="transition hover:text-white hover:underline"
                  >
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link
                    href="/child-safety"
                    className="transition hover:text-white hover:underline"
                  >
                    Child Safety &amp; Data Protection Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & Compliance Bar */}
          <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-purple-200/75 sm:flex-row">
            <p>© {new Date().getFullYear()} Kid T. All rights reserved.</p>
            <p className="text-center sm:text-right">{t.footer.copyrightRight}</p>
          </div>
        </div>
      </footer>

      {/* Full-Screen Blurred Quick Message Overlay (No Card · Big Black Text · Auto-Close in 3s) */}
      {showPromoBanner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="1 rupee per day, track your child's safety"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-white/75 p-6 backdrop-blur-xl"
          onClick={() => setShowPromoBanner(false)}
        >
          <button
            type="button"
            aria-label="Close message"
            onClick={() => setShowPromoBanner(false)}
            className="fixed top-6 right-6 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/10 text-lg font-bold text-black transition hover:bg-black/20"
          >
            ✕
          </button>

          <p className="max-w-4xl text-center text-4xl font-black tracking-tight text-black sm:text-6xl lg:text-7xl lg:leading-[1.15]">
            ₹1 per day, track your child’s{' '}
            <span className="inline-block rounded-2xl bg-[#00C853] px-4 py-1 text-black">
              safety
            </span>
            .
          </p>
        </div>
      )}
    </div>
  );
}
