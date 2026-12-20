'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BellIcon,
  CheckCircleIcon,
  ShieldIcon,
  TrackingIcon,
} from '@/components/Icons';
import { ThreeAutoMapScene } from '@/components/ThreeAutoMapScene';

interface JourneyPhase {
  id: number;
  number: string;
  shortLabel: string;
  badge: string;
  title: string;
  description: string;
  start: number;
  end: number;
  jumpTarget: number;
}

const PHASES: JourneyPhase[] = [
  {
    id: 0,
    number: '01',
    shortLabel: 'Ready',
    badge: 'Zero Daily Booking',
    title: 'Your Regular Auto Driver. Linked Once.',
    description:
      'No daily ride booking or per-ride driver accept. You link your regular neighborhood Auto Driver once via their mobile number and assign your child’s pickup & drop stops from their route.',
    start: 0.0,
    end: 0.18,
    jumpTarget: 0.04,
  },
  {
    id: 1,
    number: '02',
    shortLabel: 'Trip Starts',
    badge: 'Instant Start Alert',
    title: 'Driver Boards & Starts the Daily Ride',
    description:
      'Every morning, your verified Auto Driver simply steps into the auto and taps Start Ride. Headlights ignite and you receive an instant notification—zero manual booking needed.',
    start: 0.18,
    end: 0.32,
    jumpTarget: 0.26,
  },
  {
    id: 2,
    number: '03',
    shortLabel: '2-Min Alert',
    badge: 'Zero-Wait Countdown',
    title: '2-Minute Live Stop Countdown',
    description:
      'As the auto glides along the neighborhood route toward Stop 1, Kid T triggers a live 02:00 → 00:00 countdown so your child steps out right on time with zero roadside waiting.',
    start: 0.32,
    end: 0.5,
    jumpTarget: 0.42,
  },
  {
    id: 3,
    number: '04',
    shortLabel: 'ID Card Scan',
    badge: 'Student ID Card Scan',
    title: 'Instant Pickup Scan · Time & Location Alert',
    description:
      'At Stop 1, the driver scans your child’s Student ID Card. You immediately receive a verified “Picked Up” notification stamped with the exact time and GPS stop location.',
    start: 0.5,
    end: 0.68,
    jumpTarget: 0.59,
  },
  {
    id: 4,
    number: '05',
    shortLabel: 'Live 32 km/h',
    badge: 'Live GPS + Speed',
    title: 'Live Map Location & Driving Speed',
    description:
      'Watch your child’s auto cruise along the real-time map with transparent driving speed (32 km/h) and honest active-only GPS freshness—complete peace of mind at every turn.',
    start: 0.68,
    end: 0.84,
    jumpTarget: 0.76,
  },
  {
    id: 5,
    number: '06',
    shortLabel: 'Safe Drop-off',
    badge: 'Return Trip Ready',
    title: 'Safe Drop-off Confirmed + Same Flow Home',
    description:
      'Arriving at the School / Destination Gate triggers an instant Drop-off Confirmed alert. In the afternoon, the exact same effortless flow repeats for the return trip back to your child’s home stop.',
    start: 0.84,
    end: 1.0,
    jumpTarget: 0.96,
  },
];

function getPhaseIndex(progress: number): number {
  for (let i = 0; i < PHASES.length; i++) {
    if (progress < PHASES[i].end) return i;
  }
  return PHASES.length - 1;
}

function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, Math.min(120, Math.round(secondsLeft)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ScrollJourneyStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
      setProgress(scrolled / scrollable);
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

  const activeIdx = getPhaseIndex(progress);
  const activePhase = PHASES[activeIdx];
  const localProgress = Math.min(
    1,
    Math.max(
      0,
      (progress - activePhase.start) /
        Math.max(0.001, activePhase.end - activePhase.start),
    ),
  );

  // Monumental "KID-T" background typography fades gently as camera transitions to isometric map
  const heroWordOpacity = Math.max(0, 1 - Math.max(0, (progress - 0.16) / 0.22));
  const heroWordScale = 1 + Math.min(0.25, progress * 0.65);

  // 2-minute countdown scrubs 120s -> 0s during Phase 3 (0.32 -> 0.50)
  const countdownSeconds =
    activeIdx < 2 ? 120 : activeIdx === 2 ? 120 * (1 - localProgress) : 0;

  // Dynamic driving speed during Phase 5 (0.68 -> 0.84) settles right at 32 km/h
  const liveSpeed =
    activeIdx === 4
      ? Math.round(28 + Math.sin(localProgress * Math.PI) * 4)
      : activeIdx === 2
        ? 24
        : 0;

  function jumpToPhase(idx: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const containerTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    window.scrollTo({
      top: containerTop + PHASES[idx].jumpTarget * scrollable,
      behavior: 'smooth',
    });
  }

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      className="relative min-h-[600vh] bg-gradient-to-b from-[#FAF7FD] via-white to-[#F7F4FC]"
    >
      {/* Full-Viewport Sticky Spatial 3D Stage */}
      <div className="sticky top-16 flex h-[calc(100vh-4rem)] w-full flex-col justify-between overflow-hidden">
        {/* Soft Navi Ambient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#F3E8FF] opacity-75 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-12 h-80 w-80 rounded-full bg-[#E6FBF0] opacity-75 blur-3xl"
        />

        {/* Monumental Background Typography ("KID-T") behind the transparent 3D WebGL Scene */}
        <div
          aria-hidden="true"
          style={{
            opacity: heroWordOpacity,
            transform: `scale(${heroWordScale.toFixed(3)})`,
          }}
          className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center select-none transition-transform duration-75"
        >
          <span className="text-[22vw] font-black leading-none tracking-[-0.06em] text-[#26043A]/[0.075] sm:text-[18vw]">
            KID-T
          </span>
          <span className="-mt-2 text-xs font-extrabold uppercase tracking-[0.42em] text-[#059669]/55 sm:text-sm">
            Trust. Track. Transparency.
          </span>
        </div>

        {/* Real Three.js WebGL 3D Canvas (Transparent alpha so KID-T shines behind it!) */}
        <div className="absolute inset-0 z-10">
          <ThreeAutoMapScene progress={progress} />
        </div>

        {/* Top Floating Phase Bar */}
        <div className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB]/90 bg-white/85 px-3.5 py-2.5 shadow-card backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3 py-1 text-[11px] font-extrabold text-white">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00C853]" />
                Trust. Track. Transparency.
              </span>
              <span className="hidden text-xs font-semibold text-slate-500 md:inline">
                Interactive 3D Daily Ride · Scroll to Scrub
              </span>
            </div>

            {/* 6 Clickable Stage Pills */}
            <div className="flex flex-wrap items-center gap-1">
              {PHASES.map((phase, idx) => {
                const isActive = idx === activeIdx;
                const isDone = idx < activeIdx;
                return (
                  <button
                    key={phase.number}
                    type="button"
                    onClick={() => jumpToPhase(idx)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      isActive
                        ? 'bg-[#26043A] text-white shadow-plum'
                        : isDone
                          ? 'bg-[#E6FBF0] text-[#059669] hover:bg-[#d2f7e4]'
                          : 'bg-slate-100/80 text-slate-600 hover:bg-[#F3E8FF] hover:text-[#26043A]'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-80">
                      {phase.number}
                    </span>
                    <span className="hidden lg:inline">{phase.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Floating Split HUD: Left Story Card + Right Phase Telemetry Widget */}
        <div className="relative z-20 mx-auto w-full max-w-6xl px-4 pb-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
            {/* Left: Phase Story Card */}
            <div className="rounded-3xl border border-[#E5E7EB]/90 bg-white/90 p-5 shadow-card-hover backdrop-blur-md lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#26043A] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                  STAGE {activePhase.number} / 06
                </span>
                <span className="rounded-full bg-[#E6FBF0] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                  {activePhase.badge}
                </span>
              </div>

              <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-[#26043A] sm:text-2xl">
                {activePhase.title}
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                {activePhase.description}
              </p>

              {/* Smooth Scroll Progress Bar */}
              <div className="mt-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#26043A] via-[#A855F7] to-[#00C853] transition-[width] duration-75"
                    style={{ width: `${Math.max(4, progress * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-bold text-[#26043A]">
                  {Math.round(progress * 100)}%
                </span>
              </div>
            </div>

            {/* Right: Live Context-Aware HUD Card */}
            <div className="lg:col-span-5">
              {/* Phase 0: Driver standing by + Zero Daily Booking */}
              {activeIdx === 0 && (
                <div className="rounded-3xl border border-[#A855F7]/30 bg-white/92 p-5 shadow-card-hover backdrop-blur-md">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3E8FF] px-3 py-1 text-[11px] font-bold text-[#26043A]">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                      Auto KA-01-AU-1024 · Ready
                    </span>
                    <span className="text-[11px] font-bold text-[#059669]">
                      Zero Booking
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    <strong>Ravi Kumar</strong> is your child’s regular verified
                    Auto Driver—linked once by mobile number.
                  </p>
                  <div className="mt-3.5 flex items-center justify-between rounded-2xl bg-[#26043A] px-4 py-2.5 text-xs font-bold text-white">
                    <span>Scroll down to watch Ravi board &amp; start</span>
                    <span className="animate-bounce text-[#00C853]">↓</span>
                  </div>
                </div>
              )}

              {/* Phase 1: Driver walks in, boards & headlights ignite */}
              {activeIdx === 1 && (
                <div className="rounded-3xl border border-[#E5E7EB] bg-white/92 p-5 shadow-card-hover backdrop-blur-md">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                      <BellIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#26043A]">
                          Parent Notification
                        </span>
                        <span className="rounded-full bg-[#E6FBF0] px-2 py-0.5 text-[10px] font-bold text-[#059669]">
                          Just now
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        <strong>Ravi Kumar</strong> started the morning route in
                        Auto <span className="font-mono font-bold">KA-01-AU-1024</span>.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FAF8FD] px-3 py-2 text-[11px] font-semibold text-slate-600">
                    <span>Headlights &amp; Active GPS</span>
                    <span className="font-bold text-[#00C853]">● ON</span>
                  </div>
                </div>
              )}

              {/* Phase 2: 2-Minute Live Countdown (02:00 -> 00:00) */}
              {activeIdx === 2 && (
                <div className="rounded-3xl border border-[#F59E0B]/40 bg-white/92 p-5 shadow-card-hover backdrop-blur-md">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        ⏱ 2-Min Stop Countdown
                      </span>
                      <p className="mt-1.5 font-mono text-4xl font-extrabold tracking-tight text-[#26043A]">
                        {formatCountdown(countdownSeconds)}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                        Approaching Stop 1 · Maple Residency
                      </p>
                    </div>
                    <div className="relative h-16 w-16 shrink-0">
                      <svg
                        viewBox="0 0 80 80"
                        className="h-full w-full -rotate-90"
                      >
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
                      <div className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold text-[#26043A]">
                        STOP 1
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Phase 3: Student ID Card Scan Animation */}
              {activeIdx === 3 && (
                <div className="rounded-3xl border border-[#00C853]/40 bg-white/92 p-5 shadow-card-hover backdrop-blur-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#26043A]">
                      Student ID Card Scan
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FBF0] px-2.5 py-0.5 text-[10px] font-extrabold text-[#059669]">
                      <CheckCircleIcon className="h-3.5 w-3.5" />
                      {localProgress > 0.45 ? 'Scanned ✓' : 'Scanning...'}
                    </span>
                  </div>

                  {/* Animated Student ID Card with Moving Mint Laser Scan Bar */}
                  <div className="relative mt-3 overflow-hidden rounded-2xl border border-[#26043A]/15 bg-gradient-to-r from-[#26043A] to-[#3B0764] p-3.5 text-white">
                    <div
                      aria-hidden="true"
                      style={{
                        top: `${Math.round(((localProgress * 1.8) % 1) * 88)}%`,
                      }}
                      className="pointer-events-none absolute inset-x-0 h-0.5 bg-[#00C853] shadow-[0_0_12px_3px_rgba(0,200,83,0.9)]"
                    />
                    <div className="flex items-center justify-between text-[11px]">
                      <div>
                        <p className="font-bold text-[#FACC15]">
                          KID T · STUDENT ID
                        </p>
                        <p className="mt-0.5 text-sm font-extrabold">
                          Aarav Sharma
                        </p>
                        <p className="text-[10px] text-purple-200">
                          Stop 1 · Maple Residency Gate
                        </p>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 font-mono text-[10px] font-bold">
                        QR/ID
                      </div>
                    </div>
                  </div>

                  <p className="mt-2.5 text-[11px] font-semibold text-[#059669]">
                    Parent Notified: Picked up · 08:14 AM · Maple Residency
                  </p>
                </div>
              )}

              {/* Phase 4: Live Map Location + Driving Speed (32 km/h) */}
              {activeIdx === 4 && (
                <div className="rounded-3xl border border-[#00C853]/35 bg-white/92 p-5 shadow-card-hover backdrop-blur-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                        <TrackingIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#26043A]">
                          Live Map &amp; Driving Speed
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Passing Stop 2 · Parkview Corner
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-2.5 py-1 text-[10px] font-extrabold text-[#059669]">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                      LIVE
                    </span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Driving Speed
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-extrabold text-[#26043A]">
                        {liveSpeed}{' '}
                        <span className="text-xs font-bold text-[#059669]">
                          km/h
                        </span>
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8FD] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Route ETA
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-extrabold text-[#059669]">
                        4 <span className="text-xs font-bold">min</span>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Phase 5: Drop-off Confirmed + Return Trip Home */}
              {activeIdx === 5 && (
                <div className="rounded-3xl border border-[#00C853]/45 bg-white/92 p-5 shadow-card-hover backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                      <ShieldIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#26043A]">
                        Drop-off Confirmed · 08:26 AM
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Safely arrived at School / Destination Gate.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-2xl border border-[#A855F7]/25 bg-[#F3E8FF]/80 px-3.5 py-2.5 text-[11px] font-semibold text-[#26043A]">
                    <strong>Return Trip Included:</strong> The exact same alert,
                    ID scan, and live speed flow repeats for the afternoon ride
                    back to your child’s home stop.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
