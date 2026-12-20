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

  // Translucent "Kid T" backside typography behind standing 3D Driver & Auto (0.0 -> 0.22), fading smoothly into the map ride
  const heroWordOpacity = Math.max(
    0,
    1 - Math.max(0, (progress - 0.14) / 0.14),
  );
  const heroWordScale = 1 + Math.min(0.18, progress * 0.55);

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

        {/* Huge Translucent "Kid T" Backside Typography behind the standing 3D Driver & Auto */}
        <div
          aria-hidden="true"
          style={{
            opacity: heroWordOpacity,
            transform: `scale(${heroWordScale.toFixed(3)})`,
          }}
          className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center pb-14 select-none sm:pb-16"
        >
          <span className="text-[26vw] font-black leading-[0.88] tracking-[-0.055em] text-[#26043A]/[0.14] sm:text-[21vw] lg:text-[18vw]">
            Kid T
          </span>
          <span className="mt-2 text-[11px] font-extrabold uppercase tracking-[0.38em] text-[#059669]/45 sm:mt-3 sm:text-sm">
            Trust. Track. Transparency.
          </span>
        </div>

        {/* Full-Bleed Three.js WebGL 3D Canvas (Transparent alpha so "Kid T" shines behind the Driver & Auto) */}
        <div className="absolute inset-0 z-10">
          <ThreeAutoMapScene progress={progress} />
        </div>

        {/* Minimal, Compact, Translucent Floating Caption Pill (Bottom on Mobile, Bottom-Left on Laptop) */}
        <div className="pointer-events-none absolute inset-x-3 bottom-4 z-20 mx-auto max-w-md sm:inset-x-auto sm:bottom-6 sm:left-6 sm:mx-0 sm:max-w-[420px]">
          <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border border-[#26043A]/10 bg-white/78 px-3.5 py-2.5 shadow-[0_8px_30px_rgba(38,4,58,0.08)] backdrop-blur-md sm:px-4 sm:py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex shrink-0 items-center rounded-full bg-[#26043A] px-2 py-0.5 font-mono text-[10px] font-extrabold text-white">
                  {activePhase.number}/06
                </span>
                <p className="truncate text-xs font-extrabold tracking-tight text-[#26043A] sm:text-[13px]">
                  {activePhase.title}
                </p>
              </div>
              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
                {activePhase.subtitle}
              </p>
            </div>

            {/* Crisp Inline Live Micro-Badges (never blocking the 3D Auto) */}
            <div className="shrink-0">
              {activeIdx === 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-2.5 py-1 text-[11px] font-extrabold text-[#26043A]">
                  Scroll <span className="animate-bounce text-[#00C853]">↓</span>
                </span>
              )}

              {activeIdx === 1 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FBF0] px-2.5 py-1 text-[11px] font-extrabold text-[#059669]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00C853]" />
                  Started
                </span>
              )}

              {activeIdx === 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-900">
                  ⏱ {formatCountdown(countdownSeconds)}
                </span>
              )}

              {activeIdx === 3 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FBF0] px-2.5 py-1 text-[11px] font-extrabold text-[#059669]">
                  {localProgress > 0.35 ? 'ID Scanned ✓' : 'Scanning ID…'}
                </span>
              )}

              {activeIdx === 4 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#26043A] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#00C853]">
                  ● {liveSpeed} km/h
                </span>
              )}

              {activeIdx === 5 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FBF0] px-2.5 py-1 text-[11px] font-extrabold text-[#059669]">
                  Arrived ✓
                </span>
              )}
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
