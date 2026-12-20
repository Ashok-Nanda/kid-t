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

type SetupRole = 'parent' | 'driver';
type PolicyKey = 'privacy' | 'terms' | 'refund' | 'safety';

const POLICY_CONTENT: Record<
  PolicyKey,
  { title: string; updated: string; sections: Array<{ heading: string; body: string }> }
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
        heading: '2. Subscription Fee vs. Auto Fare',
        body: 'The ₹29/month per child subscription covers Kid T’s live GPS tracking, 2-minute stop countdowns, Student ID Card scan proofs, and instant notifications. Regular monthly auto-rickshaw fare is settled directly between the Parent and their Auto Driver.',
      },
      {
        heading: '3. Acceptable Use',
        body: 'Parents and Auto Drivers must maintain accurate mobile numbers and scan Student ID Cards honestly at pickup and drop-off points to preserve safety accuracy.',
      },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Transparent ₹29/Month Billing',
        body: 'Parent subscriptions are billed at ₹29 per child per month via UPI (PhonePe, Google Pay, Paytm, BHIM) or Debit/Credit Card. Auto Drivers use the Kid T Auto Driver App completely free (₹0/month).',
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

const PARENT_STEPS = [
  {
    step: '01',
    badge: '1 Min',
    title: 'Add Your Child & Student ID',
    body: 'Create your child’s passenger profile in the Parent App and link their Student ID Card for verified pickup & drop scans.',
  },
  {
    step: '02',
    badge: 'Mobile Number',
    title: 'Link Your Regular Auto Driver',
    body: 'Enter your trusted neighborhood Auto Driver’s mobile number once—no bidding, no searching, and no daily ride booking.',
  },
  {
    step: '03',
    badge: 'One-Time',
    title: 'Assign Pickup & Drop Stops',
    body: 'Once your driver accepts and publishes their daily route, select your child’s exact morning pickup and afternoon drop stops.',
  },
  {
    step: '04',
    badge: 'Every Day',
    title: 'Track Live Automatically',
    body: 'Receive instant trip-start alerts, 2-minute stop countdowns, Student ID scan proofs (time & GPS), and live driving speed (km/h).',
  },
];

const DRIVER_STEPS = [
  {
    step: '01',
    badge: '₹0 Free',
    title: 'Register on Driver App',
    body: 'Sign up with your mobile number and auto-rickshaw details. Kid T is 100% free forever for Auto Drivers.',
  },
  {
    step: '02',
    badge: 'Accept Once',
    title: 'Accept Regular Children',
    body: 'Approve linked children from your regular neighborhood families once onto your roster—no daily booking requests to accept.',
  },
  {
    step: '03',
    badge: 'Custom Route',
    title: 'Create Your Daily Route & Stops',
    body: 'Set up your morning and afternoon route stops once so parents can assign their child’s pickup and drop stops.',
  },
  {
    step: '04',
    badge: '1-Tap Ride',
    title: 'Start Ride & Scan Student IDs',
    body: 'Tap Start Ride each morning & afternoon. Scan each child’s Student ID Card at pickup & drop—parents get notified automatically.',
  },
];

const MARQUEE_ITEMS = [
  '₹29 / Month per Child',
  '100% Free for Auto Drivers',
  'Zero Daily Booking',
  '2-Minute Live Stop Countdown',
  'Student ID Card Pickup & Drop Scan',
  'Live GPS + Driving Speed (km/h)',
  'Morning & Afternoon Return Trips',
  'Trust. Track. Transparency.',
];

export default function LandingPage() {
  const [setupRole, setSetupRole] = useState<SetupRole>('parent');
  const [childCount, setChildCount] = useState<number>(1);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyKey | null>(null);

  function handleCopyReferral() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('KIDT-SAFE500').catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2200);
  }

  const activeSteps = setupRole === 'parent' ? PARENT_STEPS : DRIVER_STEPS;
  const monthlyTotal = childCount * 29;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Sticky Navi-Themed Top Navbar with Larger Prominent Kid T Icon */}
      <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="group flex min-w-0 items-center gap-3">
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
                Trust. Track. Transparency.
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a href="#how-it-works" className="transition hover:text-[#26043A]">
              3D Ride Story
            </a>
            <a href="#one-time-setup" className="transition hover:text-[#26043A]">
              Setup Guide
            </a>
            <a href="#pricing" className="transition hover:text-[#26043A]">
              Pricing (₹29/mo)
            </a>
            <a href="#refer-earn" className="transition hover:text-[#26043A]">
              Refer &amp; Earn
            </a>
            <a href="#policies" className="transition hover:text-[#26043A]">
              Policies
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href="http://127.0.0.1:8081"
              target="_blank"
              rel="noreferrer"
              className="hidden min-h-[40px] items-center rounded-full border border-[#E5E7EB] bg-[#E6FBF0] px-4 py-2 text-xs font-bold text-[#059669] transition hover:-translate-y-0.5 hover:bg-[#d2f7e4] sm:inline-flex"
            >
              Parent App
            </a>
            <a
              href="http://127.0.0.1:8082"
              target="_blank"
              rel="noreferrer"
              className="hidden min-h-[40px] items-center rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-bold text-[#26043A] transition hover:-translate-y-0.5 hover:bg-[#F3E8FF] lg:inline-flex"
            >
              Driver App
            </a>
            <Link
              href="/panel"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#26043A] px-4 py-2 text-xs font-bold text-white shadow-plum transition hover:-translate-y-0.5 hover:bg-[#380954]"
            >
              Operations Panel
            </Link>
          </div>
        </div>
      </header>

      {/* Spatial Three.js WebGL 3D Scroll-Driven Landing Experience (Untouched) */}
      <ScrollJourneyStage />

      {/* GiftThem-Style Smooth Infinite Trust & Feature Marquee Strip */}
      <div className="overflow-hidden border-y border-[#26043A]/10 bg-[#26043A] py-3.5 text-white">
        <div className="animate-kidt-marquee flex items-center gap-8">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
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

      {/* Section 1: Animated One-Time Setup Guide for BOTH Parents & Auto Drivers */}
      <section
        id="one-time-setup"
        className="relative overflow-hidden bg-gradient-to-b from-white via-[#FAF7FD] to-white py-16 sm:py-24"
      >
        {/* Soft Ambient Blobs */}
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
                  One-Time Setup · Zero Daily Booking
                </span>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                  Simple Setup for{' '}
                  <span className="text-[#00C853]">Parents</span> &amp;{' '}
                  <span className="text-[#7C3AED]">Auto Drivers</span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Parents never book daily rides, and Auto Drivers never have to
                  accept daily requests. Link once using the driver’s mobile
                  number and enjoy effortless morning &amp; afternoon tracking
                  all year.
                </p>
              </div>

              {/* Interactive Animated Role Switcher */}
              <div className="inline-flex w-full rounded-full border border-[#26043A]/12 bg-white p-1.5 shadow-card sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSetupRole('parent')}
                  className={`flex-1 rounded-full px-5 py-2.5 text-xs font-extrabold transition-all duration-300 sm:flex-none sm:px-6 sm:text-sm ${
                    setupRole === 'parent'
                      ? 'bg-[#26043A] text-white shadow-plum'
                      : 'text-slate-600 hover:text-[#26043A]'
                  }`}
                >
                  For Parents
                </button>
                <button
                  type="button"
                  onClick={() => setSetupRole('driver')}
                  className={`flex-1 rounded-full px-5 py-2.5 text-xs font-extrabold transition-all duration-300 sm:flex-none sm:px-6 sm:text-sm ${
                    setupRole === 'driver'
                      ? 'bg-[#00C853] text-white shadow-mint'
                      : 'text-slate-600 hover:text-[#26043A]'
                  }`}
                >
                  For Auto Drivers
                </button>
              </div>
            </div>
          </ScrollReveal>

          {/* Animated 4-Step Setup Grid */}
          <div
            key={setupRole}
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {activeSteps.map((item, idx) => (
              <ScrollReveal key={`${setupRole}-${item.step}`} delayMs={idx * 90}>
                <div className="group relative flex h-full flex-col rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-2 hover:border-[#00C853]/50 hover:shadow-card-hover">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl font-mono text-sm font-extrabold text-white transition-transform duration-300 group-hover:scale-110 ${
                        setupRole === 'parent'
                          ? 'bg-[#26043A] shadow-plum'
                          : 'bg-[#00C853] shadow-mint'
                      }`}
                    >
                      {item.step}
                    </span>
                    <span className="rounded-full bg-[#E6FBF0] px-3 py-1 text-[11px] font-extrabold text-[#059669]">
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-base font-extrabold text-[#26043A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {item.body}
                  </p>

                  <div className="mt-5 h-1 w-10 rounded-full bg-[#26043A]/15 transition-all duration-300 group-hover:w-full group-hover:bg-[#00C853]" />
                </div>
              </ScrollReveal>
            ))}
          </div>

          {/* Interactive Role CTA Banner */}
          <ScrollReveal delayMs={180}>
            <div className="mt-10 rounded-3xl border border-[#00C853]/30 bg-gradient-to-r from-[#26043A] via-[#340950] to-[#26043A] p-6 text-white shadow-plum sm:p-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#00C853]/20 px-3.5 py-1 text-xs font-bold text-[#6EE7B7]">
                    <span className="h-2 w-2 animate-ping rounded-full bg-[#00C853]" />
                    After One-Time Setup · 100% Automatic Every Day
                  </span>
                  <h3 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">
                    Morning Pickup &amp; Afternoon Return — Zero Daily Hassle
                  </h3>
                  <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                    Driver starts the ride → Parent gets instant alert →
                    2-minute live stop countdown → Student ID Card scan sends
                    exact time &amp; location → Live map + driving speed (32
                    km/h) → Safe drop notification. Same flow repeats on the way
                    back home!
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <a
                    href="http://127.0.0.1:8081"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#00C853] px-6 py-3 text-xs font-extrabold text-white shadow-mint transition hover:-translate-y-0.5 hover:bg-[#10B981]"
                  >
                    Open Parent App →
                  </a>
                  <a
                    href="http://127.0.0.1:8082"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-extrabold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
                  >
                    Open Driver App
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
                Trust. Track. Transparency.
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl">
                Built Around Parent Peace of Mind
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Every daily auto commute combines verified Student ID Card
                scans, transparent driving speed telemetry, and privacy-first
                active-only GPS.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Student ID Card Scan',
                body: 'Driver scans your child’s Student ID Card at pickup & drop-off, sending an instant timestamp and GPS location alert.',
                Icon: CheckCircleIcon,
                accent: 'bg-[#E6FBF0] text-[#059669]',
              },
              {
                title: '2-Minute Stop Countdown',
                body: 'A live 02:00 → 00:00 countdown alerts you right before the auto arrives so your child never waits outside alone.',
                Icon: BellIcon,
                accent: 'bg-amber-50 text-amber-700',
              },
              {
                title: 'Live GPS & Driving Speed',
                body: 'Track real-time map location and driving speed (km/h) during active rides with clear Live / Stale signal transparency.',
                Icon: TrackingIcon,
                accent: 'bg-[#F3E8FF] text-[#26043A]',
              },
              {
                title: 'Trusted Regular Drivers',
                body: 'Designed exclusively for Parents & verified neighborhood Auto Drivers with encrypted parent-child access control.',
                Icon: AutoRickshawIcon,
                accent: 'bg-[#E6FBF0] text-[#059669]',
              },
            ].map(({ title, body, Icon, accent }, idx) => (
              <ScrollReveal key={title} delayMs={idx * 90}>
                <div className="group h-full rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-2 hover:border-[#26043A]/20 hover:shadow-card-hover">
                  <div
                    className={`flex h-13 w-13 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-base font-extrabold text-[#26043A]">
                    {title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {body}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Transparent Pricing & Payment Details (₹29 / Month per Child) */}
      <section
        id="pricing"
        className="relative overflow-hidden border-t border-[#E5E7EB] bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#00C853]/30 bg-[#E6FBF0] px-4 py-1.5 text-xs font-extrabold text-[#059669]">
                Simple, Pocket-Friendly Pricing
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl">
                Just <span className="text-[#00C853]">₹29 / Month</span> per
                Child. Free for Auto Drivers.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Complete daily safety tracking for less than ₹1 a day. Pay
                easily via UPI or Card with zero hidden charges and cancel
                anytime.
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
                      Parent Safety Plan
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-purple-100">
                      Less than ₹1 / day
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
                          / month
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#6EE7B7]">
                        ₹29/- per child · {childCount}{' '}
                        {childCount === 1 ? 'Child' : 'Children'} selected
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
                    {[
                      'Morning & Afternoon recurring trip alerts',
                      'Live 2-minute stop arrival countdown',
                      'Student ID Card pickup & drop scan proof',
                      'Real-time GPS map & driving speed (km/h)',
                      'Instant UPI / Card monthly payment',
                      'Cancel or pause anytime · Zero lock-in',
                    ].map((feat) => (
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
                    Subscribe in Parent App (₹{monthlyTotal}/mo) →
                  </a>
                  <p className="mt-3 text-center text-[11px] text-purple-200/85">
                    Note: ₹29/month covers Kid T live tracking &amp; safety
                    notifications. Regular auto fare is paid directly to your
                    Auto Driver as usual.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Auto Driver Free Plan + Payment Methods Card */}
            <ScrollReveal delayMs={160} className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between gap-5">
                {/* Auto Driver ₹0 Forever Card */}
                <div className="rounded-3xl border border-[#E5E7EB] bg-[#FAF7FD] p-6 shadow-card transition hover:-translate-y-1 hover:shadow-card-hover sm:p-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-extrabold text-[#26043A]">
                      Auto Driver App
                    </span>
                    <span className="rounded-full bg-[#E6FBF0] px-3 py-1 text-xs font-extrabold text-[#059669]">
                      100% Free Forever
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-[#26043A]">
                      ₹0
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      / month · No commission ever
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    Auto Drivers keep 100% of their regular monthly auto fare
                    from parents. Create your daily route, scan Student IDs, and
                    build lasting trust with families at zero cost.
                  </p>
                  <a
                    href="http://127.0.0.1:8082"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#26043A]/20 bg-white px-5 py-2.5 text-xs font-extrabold text-[#26043A] transition hover:bg-[#26043A] hover:text-white"
                  >
                    Open Free Auto Driver App →
                  </a>
                </div>

                {/* Payment Details & Methods Box */}
                <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card sm:p-7">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#26043A]">
                    Supported Payment Methods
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
                    <p className="flex items-center justify-between">
                      <span className="font-semibold">Billing Cycle</span>
                      <span className="font-bold text-[#26043A]">
                        Monthly (₹29/- per child)
                      </span>
                    </p>
                    <p className="flex items-center justify-between">
                      <span className="font-semibold">Digital Invoices</span>
                      <span className="font-bold text-[#059669]">
                        Instant in Parent App
                      </span>
                    </p>
                    <p className="flex items-center justify-between">
                      <span className="font-semibold">Referral Credits</span>
                      <span className="font-bold text-[#26043A]">
                        Auto-applied on renewal
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Section 4: Refer & Earn Subscription Points Showcase */}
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
                    Refer &amp; Earn Subscription Points
                  </div>

                  <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#26043A] sm:text-4xl">
                    Invite Fellow Parents.{' '}
                    <span className="text-[#059669]">Earn +500 Points</span> on
                    Subscription.
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-700">
                    Share your personal referral code with neighbors and fellow
                    parents. The moment they activate their ₹29/month child
                    subscription, +500 gold reward points drop straight into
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
                        title: 'Friend subscribes',
                        desc: 'They activate their ₹29/mo child plan.',
                      },
                      {
                        step: '3',
                        title: 'Earn +500 Points',
                        desc: 'Auto-credited gold points for renewals.',
                      },
                    ].map((item) => (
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

                {/* Right Floating Interactive Referral Wallet Card */}
                <div className="lg:col-span-5">
                  <div className="animate-kidt-float rounded-3xl border border-[#A855F7]/35 bg-white p-6 shadow-card-hover">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Parent Reward Wallet
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FACC15] to-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#26043A] shadow-sm">
                        <span>🪙</span>
                        +500 Pts / Referral
                      </span>
                    </div>

                    <div className="mt-5 rounded-2xl bg-[#26043A] p-4 text-white sm:p-5">
                      <p className="text-[11px] font-medium text-purple-200">
                        Your Sample Referral Code
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2.5">
                        <span className="truncate font-mono text-xl font-extrabold tracking-wider text-[#FACC15] sm:text-2xl">
                          KIDT-SAFE500
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyReferral}
                          className="inline-flex min-h-[40px] shrink-0 items-center rounded-full bg-[#00C853] px-4 py-1.5 text-xs font-bold text-white shadow-mint transition hover:bg-[#10B981]"
                        >
                          {copiedCode ? 'Copied ✓' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] px-4 py-3 text-xs">
                      <span className="font-semibold text-slate-600">
                        Reward Value
                      </span>
                      <span className="font-extrabold text-[#059669]">
                        Redeem toward ₹29/mo Renewals
                      </span>
                    </div>

                    <a
                      href="http://127.0.0.1:8081"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#26043A] py-3 text-xs font-bold text-white shadow-plum transition hover:bg-[#380954]"
                    >
                      Open Parent App to Refer Friends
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
                    Trust. Track. Transparency.
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-xs text-xs leading-relaxed text-purple-200/85">
                Daily recurring auto-rickshaw tracking built exclusively for
                Parents and their trusted neighborhood Auto Drivers. Simple
                ₹29/month per child, free forever for drivers.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold text-[#6EE7B7]">
                <span className="h-2 w-2 rounded-full bg-[#00C853]" />
                Encrypted GPS · Verified Student ID Scans
              </div>
            </div>

            {/* Product & Navigation */}
            <div className="lg:col-span-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                Explore
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-purple-100/85">
                <li>
                  <a href="#how-it-works" className="transition hover:text-white">
                    3D Ride Story
                  </a>
                </li>
                <li>
                  <a
                    href="#one-time-setup"
                    onClick={() => setSetupRole('parent')}
                    className="transition hover:text-white"
                  >
                    Parent Setup Guide
                  </a>
                </li>
                <li>
                  <a
                    href="#one-time-setup"
                    onClick={() => setSetupRole('driver')}
                    className="transition hover:text-white"
                  >
                    Driver Setup Guide
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="transition hover:text-white">
                    Pricing (₹29/month)
                  </a>
                </li>
                <li>
                  <a href="#refer-earn" className="transition hover:text-white">
                    Refer &amp; Earn
                  </a>
                </li>
              </ul>
            </div>

            {/* Applications */}
            <div className="lg:col-span-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                Applications
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-purple-100/85">
                <li>
                  <a
                    href="http://127.0.0.1:8081"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    Kid T Parent App <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <a
                    href="http://127.0.0.1:8082"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    Kid T Auto Driver App <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <Link href="/panel" className="transition hover:text-white">
                    Operations Panel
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
                Policies &amp; Legal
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
            <p className="text-center sm:text-right">
              ₹29/month per child (Parents) · Free Forever for Auto Drivers ·
              UPI &amp; Card Payments Supported
            </p>
          </div>
        </div>
      </footer>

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
