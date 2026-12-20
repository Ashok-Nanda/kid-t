'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ThreeAutoMapScene } from '@/components/ThreeAutoMapScene';

interface JourneyPhase {
  id: number;
  number: string;
  title: string;
  subtitle: string;
  start: number;
  end: number;
}

const PHASES: JourneyPhase[] = [
  {
    id: 0,
    number: '01',
    title: 'Regular Auto Driver. Linked Once.',
    subtitle: 'Scroll to watch Ravi board & start your daily route',
    start: 0.0,
    end: 0.18,
  },
  {
    id: 1,
    number: '02',
    title: 'Driver Boards & Starts Daily Ride',
    subtitle: 'Headlights on · Instant Parent start notification',
    start: 0.18,
    end: 0.32,
  },
  {
    id: 2,
    number: '03',
    title: '2-Minute Live Stop Countdown',
    subtitle: 'Approaching Stop 1 · Maple Residency Gate',
    start: 0.32,
    end: 0.5,
  },
  {
    id: 3,
    number: '04',
    title: 'Student ID Card Scan at Pickup',
    subtitle: 'Verified pickup time & GPS location sent to Parent',
    start: 0.5,
    end: 0.68,
  },
  {
    id: 4,
    number: '05',
    title: 'Live Map & Driving Speed',
    subtitle: 'Transparent real-time GPS along the daily route',
    start: 0.68,
    end: 0.84,
  },
  {
    id: 5,
    number: '06',
    title: 'Safe Drop-off at School Campus',
    subtitle: 'Same effortless flow repeats for the afternoon return',
    start: 0.84,
    end: 1.0,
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

  // 2-minute countdown scrubs 02:00 -> 00:00 during Step 3 (0.32 -> 0.50)
  const countdownSeconds =
    activeIdx < 2 ? 120 : activeIdx === 2 ? 120 * (1 - localProgress) : 0;

  // Dynamic driving speed during Step 5 (0.68 -> 0.84) settles cleanly at 32 km/h
  const liveSpeed =
    activeIdx === 4
      ? Math.round(29 + Math.sin(localProgress * Math.PI) * 3)
      : 32;

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      className="relative min-h-[560vh] bg-gradient-to-b from-[#FAF7FD] via-white to-[#F7F4FC]"
    >
      {/* Full-Viewport Sticky 3D Stage — 100% Open Center for the 3D Auto Ride */}
      <div className="sticky top-16 h-[calc(100dvh-4rem)] w-full overflow-hidden">
        {/* Soft Ambient Backdrop Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#F3E8FF] opacity-70 blur-3xl sm:h-96 sm:w-96"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#E6FBF0] opacity-70 blur-3xl sm:h-96 sm:w-96"
        />

        {/* Full-Bleed Three.js WebGL 3D Canvas (includes 3D world-space translucent "Kid T" behind Driver & Auto) */}
        <div className="absolute inset-0 z-10">
          <ThreeAutoMapScene progress={progress} />
        </div>

        {/* Larger, Clearly Readable Floating Step Card (Bottom on Mobile, Bottom-Left on Laptop) */}
        <div className="pointer-events-none absolute inset-x-3 bottom-5 z-20 mx-auto max-w-lg sm:inset-x-auto sm:bottom-8 sm:left-8 sm:mx-0 sm:w-[460px] lg:w-[510px]">
          <div className="pointer-events-auto rounded-3xl border border-[#26043A]/12 bg-white/88 p-4 shadow-[0_16px_48px_rgba(38,4,58,0.12)] backdrop-blur-lg sm:p-5 lg:p-6">
            {/* Top Row: Step Number + Live Telemetry / Status Badge */}
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center rounded-full bg-[#26043A] px-3 py-1 font-mono text-[11px] font-extrabold tracking-wider text-white sm:text-xs">
                STEP {activePhase.number} / 06
              </span>

              <div className="shrink-0">
                {activeIdx === 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-extrabold text-[#26043A]">
                    Scroll to Ride <span className="animate-bounce text-[#00C853]">↓</span>
                  </span>
                )}

                {activeIdx === 1 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-3 py-1 text-xs font-extrabold text-[#059669]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                    Ride Started
                  </span>
                )}

                {activeIdx === 2 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-mono text-xs font-extrabold text-amber-900 sm:text-sm">
                    ⏱ {formatCountdown(countdownSeconds)}
                  </span>
                )}

                {activeIdx === 3 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-3 py-1 text-xs font-extrabold text-[#059669]">
                    {localProgress > 0.35 ? 'ID Scanned ✓' : 'Scanning ID…'}
                  </span>
                )}

                {activeIdx === 4 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3 py-1 font-mono text-xs font-extrabold text-[#00C853] sm:text-sm">
                    ● {liveSpeed} km/h
                  </span>
                )}

                {activeIdx === 5 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-3 py-1 text-xs font-extrabold text-[#059669]">
                    Dropped Safely ✓
                  </span>
                )}
              </div>
            </div>

            {/* Step Title & Explanation */}
            <h3 className="mt-3 text-base font-extrabold leading-snug tracking-tight text-[#26043A] sm:text-xl">
              {activePhase.title}
            </h3>
            <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 sm:text-sm">
              {activePhase.subtitle}
            </p>

            {/* 6-Step Progress Dots */}
            <div className="mt-3.5 flex items-center gap-1.5">
              {PHASES.map((phase, idx) => (
                <div
                  key={phase.id}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIdx
                      ? 'w-7 bg-[#00C853]'
                      : idx < activeIdx
                        ? 'w-2.5 bg-[#26043A]/60'
                        : 'w-2 bg-[#26043A]/15'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Subtle Thin Progress Bar at the Very Bottom Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-1 bg-[#26043A]/10"
        >
          <div
            className="h-full bg-gradient-to-r from-[#26043A] via-[#A855F7] to-[#00C853] transition-[width] duration-75"
            style={{ width: `${Math.max(2, progress * 100)}%` }}
          />
        </div>
      </div>
    </section>
  );
}
