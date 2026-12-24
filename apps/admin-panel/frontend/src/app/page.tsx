'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AutoRickshawIcon,
  BellIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  TrackingIcon,
} from '@/components/Icons';
import { ScrollJourneyStage } from '@/components/ScrollJourneyStage';
import { ScrollReveal } from '@/components/ScrollReveal';
import { SetupPhonePreview } from '@/components/SetupPhonePreview';
import {
  LANDING_TRANSLATIONS,
  LANG_OPTIONS,
  type LandingLang,
} from '@/lib/landingTranslations';

type SetupRole = 'parent' | 'driver';
type PolicyKey = 'privacy' | 'terms' | 'refund' | 'safety';

const POLICY_CONTENT: Record<
  PolicyKey,
  {
    title: string;
    updated: string;
    sections: Array<{ heading: string; body: string }>;
  }
> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Active-Ride-Only Location Tracking',
        body: 'Kid T tracks your linked Auto Driver’s GPS location and driving speed strictly during active morning and afternoon rides. Location telemetry stops automatically the moment the trip ends.',
      },
      {
        heading: '2. Encrypted Child & Parent Records',
        body: 'Child profiles, Student ID Card codes, and parent phone numbers are encrypted at rest (AES-256-GCM) and in transit (TLS). Lock-screen notifications are PII-minimized so sensitive details are never exposed.',
      },
      {
        heading: '3. Strict Role-Scoped Access',
        body: 'Only the verified Parent who added the child and the neighborhood Auto Driver explicitly linked via mobile number can view that child’s pickup/drop stop and ride status.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Platform Scope (Parents & Private Auto Drivers)',
        body: 'Kid T is a safety, live tracking, and notification platform connecting Parents with their regular neighborhood Auto Drivers. Kid T does not operate school buses, school vans, or per-ride booking marketplaces.',
      },
      {
        heading: '2. Parent Subscription (₹29/mo) & Driver Reward (₹11/child)',
        body: 'Parents pay ₹29/month per child for Kid T’s live GPS tracking, 2-minute countdowns, Student ID Card scan proofs, and notifications. Auto Drivers use the app free and earn ₹11/- per active subscribed child per month. Regular monthly auto fare is paid directly to the Auto Driver.',
      },
      {
        heading: '3. Referral Program Terms (Max 6 Referrals)',
        body: 'Each parent may earn up to 6 free subscription months via referrals (1 month free per successful referral once the invited parent activates their ₹29/month child subscription).',
      },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Transparent ₹29/Month Billing',
        body: 'Parent subscriptions are billed at ₹29 per child per month via UPI (PhonePe, Google Pay, Paytm, BHIM) or Debit/Credit Card. Auto Drivers pay ₹0 and receive ₹11/- per subscribed child directly via UPI.',
      },
      {
        heading: '2. Cancel Anytime — No Lock-In',
        body: 'You can pause or cancel your monthly child subscription anytime from the Parent App before the next billing cycle. Your active tracking continues until the end of the paid month.',
      },
      {
        heading: '3. Duplicate Charge & Service Refunds',
        body: 'If you are accidentally double-charged or experience a verified billing error, a full refund is processed back to your original UPI/card payment method within 5–7 business days.',
      },
    ],
  },
  safety: {
    title: 'Child Safety & Data Protection Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. One-Time Verified Driver Linking',
        body: 'No stranger can view or request your child’s ride. Linking requires the Parent to enter their regular Auto Driver’s verified mobile number and the Driver to accept once onto their roster.',
      },
      {
        heading: '2. Verified Student ID Card Scan Proofs',
        body: 'Every pickup and drop-off is confirmed via Student ID Card scan, immediately sending the exact timestamp and GPS coordinates to the Parent.',
      },
      {
        heading: '3. Data Retention & Deletion',
        body: 'Parents may remove a child profile or request full account data deletion at any time via the Parent App or Kid T Operations Support.',
      },
    ],
  },
};

export default function LandingPage() {
  const [lang, setLang] = useState<LandingLang>('en');
  const [setupRole, setSetupRole] = useState<SetupRole>('parent');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [childCount, setChildCount] = useState<number>(1);
  const [driverKidsCount, setDriverKidsCount] = useState<number>(10);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyKey | null>(null);
  const [showPromoBanner, setShowPromoBanner] = useState(true);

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

  const safetyIcons = [
    { Icon: CheckCircleIcon, accent: 'bg-[#E6FBF0] text-[#059669]' },
    { Icon: BellIcon, accent: 'bg-amber-50 text-amber-700' },
    { Icon: TrackingIcon, accent: 'bg-[#F3E8FF] text-[#26043A]' },
    { Icon: AutoRickshawIcon, accent: 'bg-[#E6FBF0] text-[#059669]' },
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

            <Link
              href="/panel"
              className="hidden min-h-[38px] items-center gap-1.5 rounded-full bg-[#26043A] px-4 py-2 text-xs font-bold text-white shadow-plum transition hover:-translate-y-0.5 hover:bg-[#380954] sm:inline-flex"
            >
              {t.nav.opsPanel}
            </Link>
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
                <a
                  href="http://127.0.0.1:8081"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#00C853] px-7 py-3 text-xs font-extrabold text-white shadow-mint transition hover:-translate-y-0.5 hover:bg-[#10B981] sm:text-sm"
                >
                  Open Parent App →
                </a>
                <a
                  href="#pricing"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20 sm:text-sm"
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
                  <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                    {t.setup.bannerBody}
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <a
                    href="http://127.0.0.1:8081"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#00C853] px-6 py-3 text-xs font-extrabold text-white shadow-mint transition hover:-translate-y-0.5 hover:bg-[#10B981]"
                  >
                    {t.setup.openParent}
                  </a>
                  <a
                    href="http://127.0.0.1:8082"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-extrabold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
                  >
                    {t.setup.openDriver}
                  </a>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Section 2: Safety & Transparency Pillars */}
      <section
        id="safety"
        className="border-t border-[#E5E7EB] bg-[#F8F9FB] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-3.5 py-1 text-xs font-extrabold text-[#059669]">
                {t.tagline}
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl">
                {t.safety.heading}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                {t.safety.subtext}
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.safety.cards.map((card, idx) => {
              const { Icon, accent } = safetyIcons[idx];
              return (
                <ScrollReveal key={card.title} delayMs={idx * 90}>
                  <div className="group h-full rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-2 hover:border-[#26043A]/20 hover:shadow-card-hover">
                    <div
                      className={`flex h-13 w-13 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${accent}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 text-base font-extrabold text-[#26043A]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                      {card.body}
                    </p>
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

                <div className="mt-8">
                  <a
                    href="http://127.0.0.1:8081"
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#00C853] px-6 py-3.5 text-sm font-extrabold text-white shadow-mint transition hover:-translate-y-0.5 hover:bg-[#10B981]"
                  >
                    {t.pricing.subscribeCta} (₹{monthlyTotal}/mo) →
                  </a>
                  <p className="mt-3 text-center text-[11px] text-purple-200/85">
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
                  <a
                    href="http://127.0.0.1:8082"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center rounded-full bg-[#26043A] px-5 py-2.5 text-xs font-extrabold text-white shadow-plum transition hover:bg-[#380954]"
                  >
                    {t.pricing.driverCta}
                  </a>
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

                    <a
                      href="http://127.0.0.1:8081"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#26043A] py-3 text-xs font-bold text-white shadow-plum transition hover:bg-[#380954]"
                    >
                      {t.refer.cta}
                      <ExternalLinkIcon className="h-3.5 w-3.5" />
                    </a>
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
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-purple-100/85">
                <li>
                  <a
                    href="http://127.0.0.1:8081"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    {t.nav.parentApp} <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <a
                    href="http://127.0.0.1:8082"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    {t.nav.driverApp} <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <Link href="/panel/admin" className="transition hover:text-white">
                    Admin Panel
                  </Link>
                </li>
                <li>
                  <Link href="/panel/support" className="transition hover:text-white">
                    Support Panel
                  </Link>
                </li>
                <li>
                  <a
                    href="http://localhost:4000/api/docs"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    API Swagger Docs <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Policies & Legal */}
            <div className="lg:col-span-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                {t.footer.policiesTitle}
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-purple-100/85">
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('privacy')}
                    className="text-left transition hover:text-white hover:underline"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('terms')}
                    className="text-left transition hover:text-white hover:underline"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('refund')}
                    className="text-left transition hover:text-white hover:underline"
                  >
                    Refund &amp; Cancellation Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('safety')}
                    className="text-left transition hover:text-white hover:underline"
                  >
                    Child Safety &amp; Data Protection Policy
                  </button>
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

      {/* App-Style Opening Bottom Popup Banner */}
      {showPromoBanner && !activePolicy && (
        <div
          role="region"
          aria-label="Less than 1 rupee a day safety banner"
          className="fixed inset-x-0 bottom-4 z-[90] flex justify-center px-3 sm:bottom-6 sm:px-6"
        >
          <div className="relative flex w-full max-w-2xl flex-col gap-3 rounded-3xl border-2 border-[#00C853]/50 bg-[#26043A] p-4 text-white shadow-2xl sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <button
              type="button"
              aria-label="Close banner"
              onClick={() => setShowPromoBanner(false)}
              className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white transition hover:bg-white/25 sm:static sm:order-3 sm:h-8 sm:w-8 sm:shrink-0"
            >
              ✕
            </button>

            <div className="flex items-start gap-3 pr-8 sm:items-center sm:pr-0">
              <img
                src="/kid-t-icon.png"
                alt="Kid T"
                className="h-11 w-11 shrink-0 rounded-2xl bg-white/10 object-contain p-1"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00C853] px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white">
                  LESS THAN ₹1 / DAY
                </span>
                <p className="mt-1 text-sm font-extrabold leading-snug text-white sm:text-[15px]">
                  Less than ₹1 a day to monitor your child’s safety.
                </p>
                <p className="mt-0.5 text-[11px] text-purple-200">
                  ₹29/month per child · Live GPS, 2-min countdown &amp; Student ID scan alerts.
                </p>
              </div>
            </div>

            <a
              href="#parent-safety-services"
              onClick={() => setShowPromoBanner(false)}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full bg-[#FACC15] px-5 py-2 text-xs font-extrabold text-[#26043A] shadow-sm transition hover:bg-[#FDE047] sm:order-2"
            >
              View Features →
            </a>
          </div>
        </div>
      )}

      {/* Clean Interactive Policy Modal */}
      {activePolicy && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={POLICY_CONTENT[activePolicy].title}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#26043A]/65 p-4 backdrop-blur-sm"
          onClick={() => setActivePolicy(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
              <div>
                <span className="inline-flex rounded-full bg-[#E6FBF0] px-3 py-0.5 text-[11px] font-bold text-[#059669]">
                  {POLICY_CONTENT[activePolicy].updated}
                </span>
                <h3 className="mt-2 text-xl font-extrabold text-[#26043A]">
                  {POLICY_CONTENT[activePolicy].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePolicy(null)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-sm font-extrabold text-[#26043A] transition hover:bg-[#26043A] hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {POLICY_CONTENT[activePolicy].sections.map((sec) => (
                <div key={sec.heading}>
                  <h4 className="text-sm font-extrabold text-[#26043A]">
                    {sec.heading}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex justify-end border-t border-[#E5E7EB] pt-4">
              <button
                type="button"
                onClick={() => setActivePolicy(null)}
                className="rounded-full bg-[#26043A] px-6 py-2.5 text-xs font-extrabold text-white shadow-plum transition hover:bg-[#380954]"
              >
                Close Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
