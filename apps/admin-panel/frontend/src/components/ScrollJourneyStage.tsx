'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AutoRickshawIcon,
  BellIcon,
  CheckCircleIcon,
  ShieldIcon,
  TrackingIcon,
} from '@/components/Icons';

interface JourneyStep {
  number: string;
  shortLabel: string;
  title: string;
  description: string;
  badge: string;
  roadPosition: number; // 0..100 percentage
}

const STEPS: JourneyStep[] = [
  {
    number: '01',
    shortLabel: 'Trip Starts',
    title: 'Driver Starts the Trip',
    description:
      'Verified auto driver starts the scheduled ride from the Driver App. The parent immediately receives an instant push notification with the auto registration and driver details.',
    badge: 'Instant Start Alert',
    roadPosition: 8,
  },
  {
    number: '02',
    shortLabel: '2-Min Alert',
    title: '2-Minute Stop Countdown',
    description:
      '2 minutes before the auto reaches your pickup stop, an animated live countdown (02:00 → 00:00) alerts the parent so your child steps out right on time with zero wait.',
    badge: 'Zero-Wait Countdown',
    roadPosition: 29,
  },
  {
    number: '03',
    shortLabel: 'Pickup OTP',
    title: 'Verified Pickup + Instant Notification',
    description:
      'At the pickup stop, the driver verifies your 4-digit Pickup OTP. The moment it matches, parents receive an instant boarding confirmation notification.',
    badge: '4-Digit Pickup OTP',
    roadPosition: 50,
  },
  {
    number: '04',
    shortLabel: 'Live GPS',
    title: 'Live Safe Auto Tracking',
    description:
      'Follow your child’s auto in real time on a crisp live map with an honest Live / Stale signal indicator—so you always know the exact freshness of every GPS ping.',
    badge: 'Honest Live / Stale GPS',
    roadPosition: 71,
  },
  {
    number: '05',
    shortLabel: 'Safe Handover',
    title: 'Verified Drop-off + Safe Handover',
    description:
      'A 4-digit Handover OTP confirms safe drop-off to the authorized receiver. Parents receive an instant drop-off notification and live GPS stops automatically for privacy.',
    badge: 'Auto-Off Privacy GPS',
    roadPosition: 92,
  },
];

function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, Math.min(120, Math.round(secondsLeft)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ScrollJourneyStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
      const next = scrolled / scrollable;
      setProgress(next);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const activeStepIdx = Math.min(4, Math.floor(progress * 5));
  const activeStep = STEPS[activeStepIdx];

  // Progress within the active step (0..1) for micro-animations
  const stepLocalProgress = Math.min(
    1,
    Math.max(0, progress * 5 - activeStepIdx),
  );

  // Countdown value for Step 2: scrubs from 120s -> 0s
  const countdownSeconds =
    activeStepIdx < 1
      ? 120
      : activeStepIdx === 1
        ? 120 * (1 - stepLocalProgress)
        : 0;

  // Auto horizontal position along the road (8% to 92%)
  const autoLeftPercent = 8 + progress * 84;
  // Subtle natural suspension bounce while scrolling
  const autoBounceY = Math.sin(progress * Math.PI * 18) * 2.5;

  // Dynamic callout above the moving 3D Auto
  const floatingAutoLabel =
    activeStepIdx === 0
      ? 'Trip Started • Push Sent'
      : activeStepIdx === 1
        ? `Arriving in ${formatCountdown(countdownSeconds)}`
        : activeStepIdx === 2
          ? 'Pickup OTP 4829 Verified ✓'
          : activeStepIdx === 3
            ? 'GPS Live • 26 km/h'
            : 'Safe Handover Complete ✓';

  function jumpToStep(index: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const containerTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    // Target the sweet spot inside each step slice
    const targetProgress = Math.min(0.98, (index + 0.35) / 5);
    window.scrollTo({
      top: containerTop + targetProgress * scrollable,
      behavior: 'smooth',
    });
  }

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      className="relative min-h-[420vh] bg-gradient-to-b from-white via-[#FAF7FD] to-white"
    >
      {/* Fixed-Viewport Sticky Stage */}
      <div className="sticky top-0 flex min-h-screen flex-col justify-center overflow-hidden py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Top Header + Step Jump Pills */}
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#A855F7]/30 bg-[#F3E8FF] px-3.5 py-1 text-xs font-semibold text-[#26043A]">
                <span className="h-2 w-2 rounded-full bg-[#00C853]" />
                Interactive Ride Journey • Scroll to Scrub
              </span>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#26043A] sm:text-3xl">
                Every Minute of Your Child’s Auto Ride, Verified.
              </h2>
            </div>

            {/* Clickable 5-Step Quick-Jump Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {STEPS.map((step, idx) => {
                const isActive = idx === activeStepIdx;
                const isDone = idx < activeStepIdx;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => jumpToStep(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-[#26043A] text-white shadow-plum'
                        : isDone
                          ? 'bg-[#E6FBF0] text-[#059669] hover:bg-[#d2f7e4]'
                          : 'border border-[#E5E7EB] bg-white text-slate-600 hover:border-[#26043A]/40 hover:text-[#26043A]'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-80">
                      {step.number}
                    </span>
                    <span className="hidden sm:inline">{step.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Interactive Road Canvas (3D Auto moves with scroll) */}
          <div className="mt-6 rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-card-hover sm:p-7">
            <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-gradient-to-b from-[#F8FAFC] via-[#F2FBF6] to-[#E6FBF0]/50 sm:h-52">
              {/* Subtle city skyline silhouettes in background */}
              <svg
                viewBox="0 0 1000 180"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full opacity-45"
                aria-hidden="true"
              >
                <path
                  d="M0 120 L0 88 L42 88 L42 64 L85 64 L85 95 L130 95 L130 55 L178 55 L178 90 L240 90 L240 72 L295 72 L295 102 L365 102 L365 58 L420 58 L420 84 L485 84 L485 62 L540 62 L540 94 L610 94 L610 50 L675 50 L675 88 L740 88 L740 70 L815 70 L815 95 L880 95 L880 60 L945 60 L945 86 L1000 86 L1000 120 Z"
                  fill="#EDE9FE"
                />
                {/* Soft mint trees */}
                <circle cx="110" cy="108" r="14" fill="#D1FAE5" />
                <circle cx="330" cy="110" r="16" fill="#D1FAE5" />
                <circle cx="575" cy="108" r="14" fill="#D1FAE5" />
                <circle cx="790" cy="110" r="16" fill="#D1FAE5" />
              </svg>

              {/* Road Track */}
              <div className="absolute inset-x-6 bottom-8 h-6 rounded-full bg-[#1F122B] shadow-inner">
                {/* Dashed center lane */}
                <div className="absolute inset-x-4 top-1/2 h-0.5 -translate-y-1/2 border-t-2 border-dashed border-white/30" />

                {/* Active Vibrant Mint Route Glow Trail */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#00C853] via-[#10B981] to-[#34D399] shadow-[0_0_18px_rgba(0,200,83,0.65)] transition-[width] duration-75"
                  style={{ width: `${Math.min(100, Math.max(6, autoLeftPercent))}%` }}
                />
              </div>

              {/* 5 Milestone Pins along the Road */}
              {STEPS.map((step, idx) => {
                const reached = idx <= activeStepIdx;
                const current = idx === activeStepIdx;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => jumpToStep(idx)}
                    style={{ left: `${step.roadPosition}%` }}
                    className="group absolute bottom-3.5 -translate-x-1/2 text-center focus:outline-none"
                    aria-label={`Jump to step ${step.number}: ${step.title}`}
                  >
                    <div
                      className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full border-2 transition-transform ${
                        current
                          ? 'scale-125 border-white bg-[#26043A] ring-4 ring-[#00C853]/35'
                          : reached
                            ? 'border-white bg-[#00C853]'
                            : 'border-white bg-slate-300 group-hover:bg-[#26043A]'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    </div>
                    <span
                      className={`mt-1 block whitespace-nowrap text-[10px] font-bold ${
                        current ? 'text-[#26043A]' : 'text-slate-500'
                      }`}
                    >
                      {step.shortLabel}
                    </span>
                  </button>
                );
              })}

              {/* Moving 3D Auto with Scroll-Driven Translation & Floating Callout */}
              <div
                style={{
                  left: `${autoLeftPercent}%`,
                  transform: `translate(-50%, ${autoBounceY.toFixed(1)}px)`,
                }}
                className="pointer-events-none absolute bottom-10 z-20 flex flex-col items-center transition-[left] duration-75"
              >
                {/* Floating Live Status Pill above Auto */}
                <div className="mb-1 flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E5E7EB] bg-white/95 px-3 py-1 text-[11px] font-bold text-[#26043A] shadow-md backdrop-blur">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      activeStepIdx === 1
                        ? 'animate-ping bg-[#F59E0B]'
                        : 'bg-[#00C853]'
                    }`}
                  />
                  <span>{floatingAutoLabel}</span>
                </div>

                {/* 3D Auto Image (with graceful fallback) */}
                {!imgError ? (
                  <img
                    src="/auto-3d.png"
                    alt="Kid T Verified 3D Auto"
                    onError={() => setImgError(true)}
                    className="h-20 w-auto select-none object-contain drop-shadow-[0_10px_14px_rgba(38,4,58,0.22)] mix-blend-multiply sm:h-24"
                  />
                ) : (
                  <div className="flex h-16 w-24 items-center justify-center rounded-2xl border-2 border-[#26043A] bg-[#FACC15] text-[#26043A] shadow-md">
                    <AutoRickshawIcon className="h-9 w-9" />
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Split: Active Step Copy + Dynamic Step Widget */}
            <div className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              {/* Left: Step Explanation */}
              <div className="lg:col-span-7">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-[#26043A] px-3 py-1 font-mono text-xs font-bold text-white">
                    STEP {activeStep.number} / 05
                  </span>
                  <span className="rounded-full bg-[#E6FBF0] px-3 py-1 text-xs font-semibold text-[#059669]">
                    {activeStep.badge}
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-extrabold tracking-tight text-[#26043A] sm:text-2xl">
                  {activeStep.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {activeStep.description}
                </p>

                {/* Scroll progress bar */}
                <div className="mt-5 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#26043A] via-[#A855F7] to-[#00C853] transition-[width] duration-75"
                      style={{ width: `${Math.max(4, progress * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-bold text-[#26043A]">
                    {Math.round(progress * 100)}%
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Scroll up or down smoothly to scrub through all 5 ride stages, or click any step pill above.
                </p>
              </div>

              {/* Right: Live Step-Specific Interactive Visual Card */}
              <div className="lg:col-span-5">
                {activeStepIdx === 0 && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                        <BellIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#26043A]">
                            Parent Push Notification
                          </span>
                          <span className="text-[10px] font-semibold text-[#059669]">
                            Just now
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Verified driver <strong>Ravi Kumar</strong> started the
                          ride in Auto <span className="font-mono font-bold">KA-01-AU-1024</span>.
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-slate-600">
                        Driver License & KYC
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FBF0] px-2.5 py-0.5 font-bold text-[#059669]">
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    </div>
                  </div>
                )}

                {activeStepIdx === 1 && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                          ⏱ 2-Min Stop Countdown
                        </span>
                        <p className="mt-2 font-mono text-4xl font-extrabold tracking-tight text-[#26043A]">
                          {formatCountdown(countdownSeconds)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Auto arriving at your gate — zero waiting!
                        </p>
                      </div>
                      {/* Radial progress ring */}
                      <div className="relative h-20 w-20 shrink-0">
                        <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
                          <circle
                            cx="40"
                            cy="40"
                            r="32"
                            fill="none"
                            stroke="#E5E7EB"
                            strokeWidth="7"
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="32"
                            fill="none"
                            stroke="#00C853"
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={2 * Math.PI * 32}
                            strokeDashoffset={
                              2 * Math.PI * 32 * (1 - countdownSeconds / 120)
                            }
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[#26043A]">
                          READY
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeStepIdx === 2 && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#26043A]">
                        4-Digit Pickup OTP Verification
                      </span>
                      <span className="rounded-full bg-[#E6FBF0] px-2.5 py-0.5 text-[10px] font-bold text-[#059669]">
                        Verified ✓
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-2.5">
                      {['4', '8', '2', '9'].map((digit, i) => {
                        const lit = stepLocalProgress >= i * 0.2;
                        return (
                          <div
                            key={digit}
                            className={`flex h-12 items-center justify-center rounded-xl border-2 font-mono text-xl font-extrabold transition ${
                              lit
                                ? 'border-[#00C853] bg-[#E6FBF0] text-[#26043A]'
                                : 'border-[#E5E7EB] bg-white text-slate-400'
                            }`}
                          >
                            {digit}
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-3 text-xs text-slate-600">
                      Instant notification sent: <strong>Child picked up safely at 08:14 AM.</strong>
                    </p>
                  </div>
                )}

                {activeStepIdx === 3 && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                          <TrackingIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#26043A]">
                            Active-Only Live GPS
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Updated 2s ago • 26 km/h
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-2.5 py-1 text-[11px] font-bold text-[#059669]">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                        LIVE
                      </span>
                    </div>
                    <div className="mt-3.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-800">
                      <strong>Honest Signal Guard:</strong> If driver network drops
                      for &gt;30s, the badge transparently switches to{' '}
                      <span className="font-bold">Stale</span>—never faking movement.
                    </div>
                  </div>
                )}

                {activeStepIdx === 4 && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#26043A]">
                        4-Digit Handover OTP Confirmed
                      </span>
                      <span className="font-mono text-xs font-bold text-[#059669]">
                        7 • 3 • 1 • 5
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#00C853]/30 bg-[#E6FBF0] p-3">
                      <ShieldIcon className="h-6 w-6 shrink-0 text-[#059669]" />
                      <div className="text-xs">
                        <p className="font-bold text-[#26043A]">
                          Safe Drop-off Completed
                        </p>
                        <p className="text-slate-600">
                          Parent notified immediately &amp; live GPS tracking stopped automatically.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
