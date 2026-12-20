'use client';

import React from 'react';
import type { JourneyRecord } from '@/lib/api-client';
import { AutoRickshawIcon } from './Icons';

export function LiveMapCanvas({
  selectedJourney,
  activeRidesCount,
}: {
  selectedJourney: JourneyRecord | null;
  activeRidesCount: number;
}) {
  const isLive = selectedJourney?.status === 'ACTIVE';
  const autoReg = selectedJourney?.vehicle.registrationNumber ?? 'KA-01-AU-1024';
  const routeCode = selectedJourney?.route.code ?? 'R-101';
  const routeName = selectedJourney?.route.name ?? 'Indiranagar Pickup Loop';
  const driverName = selectedJourney?.driver.user.displayName ?? 'Verified Auto Driver';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#DCE6F0] bg-[#EEF5EF]">
      {/* Top-left floating live indicator */}
      <div className="absolute left-3.5 top-3.5 z-10 flex items-center gap-2 rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur">
        <span
          className={`h-2 w-2 rounded-full ${
            activeRidesCount > 0 ? 'animate-pulse bg-emerald-500' : 'bg-amber-400'
          }`}
        />
        <span>
          {activeRidesCount > 0
            ? `Live • ${activeRidesCount} Active Auto${activeRidesCount > 1 ? 's' : ''}`
            : 'Active-Only GPS • Standby'}
        </span>
      </div>

      {/* Floating Auto Callout Card (matching admin.png) */}
      <div className="absolute right-4 top-4 z-10 w-60 rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8F1FD] text-[#1A73E8]">
            <AutoRickshawIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <p className="truncate font-mono text-xs font-bold text-slate-900">
                Auto {autoReg}
              </p>
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                  isLive
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-sky-100 text-sky-700'
                }`}
              >
                {isLive ? 'Live' : 'Active-Only'}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
              {routeCode} · {driverName}
            </p>
            <div className="mt-1.5 flex items-center gap-3 text-[10px] text-slate-500">
              <span>
                Speed:{' '}
                <strong className="text-slate-800">
                  {isLive ? '28 km/h' : '0 km/h'}
                </strong>
              </span>
              <span>
                ETA:{' '}
                <strong className="text-slate-800">
                  {isLive ? '4 min' : 'Scheduled'}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Rich SVG Street Map */}
      <svg
        viewBox="0 0 680 340"
        className="h-[320px] w-full select-none object-cover"
        role="img"
        aria-label="Live Auto Ride Map Canvas"
      >
        {/* Map base */}
        <rect width="680" height="340" fill="#EFF5F0" />

        {/* Urban blocks / parks */}
        <polygon points="0,0 190,0 165,120 0,105" fill="#DFF0E2" />
        <polygon points="470,0 680,0 680,145 505,115" fill="#E3F2E6" />
        <polygon points="40,180 215,170 235,310 25,320" fill="#D9EEDC" />
        <polygon points="430,210 640,200 660,340 420,340" fill="#E5EFE7" />

        {/* Subtle water channel */}
        <path
          d="M -10 295 Q 115 245 205 268 T 410 325 T 690 275 L 690 340 L -10 340 Z"
          fill="#CBE6FB"
          opacity="0.7"
        />

        {/* Secondary street grid */}
        <g stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.9">
          <line x1="0" y1="68" x2="680" y2="92" />
          <line x1="0" y1="145" x2="680" y2="165" />
          <line x1="0" y1="228" x2="680" y2="210" />
          <line x1="95" y1="0" x2="72" y2="340" />
          <line x1="215" y1="0" x2="238" y2="340" />
          <line x1="355" y1="0" x2="340" y2="340" />
          <line x1="495" y1="0" x2="525" y2="340" />
          <line x1="600" y1="0" x2="585" y2="340" />
        </g>

        {/* Major arterial roads (with subtle casing) */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -10 315 L 185 215 L 395 162 L 690 45" stroke="#D5E0EA" strokeWidth="14" />
          <path d="M -10 315 L 185 215 L 395 162 L 690 45" stroke="#FFFFFF" strokeWidth="10" />

          <path d="M 140 -10 L 265 135 L 435 190 L 560 350" stroke="#D5E0EA" strokeWidth="12" />
          <path d="M 140 -10 L 265 135 L 435 190 L 560 350" stroke="#FFFFFF" strokeWidth="8.5" />
        </g>

        {/* Active Auto Route Polyline (Royal Blue matching admin.png) */}
        <path
          d="M 88 265 L 185 215 L 265 135 L 395 162 L 488 124"
          fill="none"
          stroke="#1A73E8"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 88 265 L 185 215 L 265 135 L 395 162 L 488 124"
          fill="none"
          stroke="#60A5FA"
          strokeWidth="2"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />

        {/* Pickup Stop Pin (Start) */}
        <g transform="translate(88, 265)">
          <circle r="10" fill="#10B981" opacity="0.22" />
          <circle r="5.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
        </g>
        <g transform="translate(36, 286)">
          <rect x="0" y="-11" width="112" height="19" rx="9.5" fill="#FFFFFF" opacity="0.92" />
          <text x="56" y="2" textAnchor="middle" className="fill-slate-700 text-[9.5px] font-semibold">
            Parent Pickup Stop
          </text>
        </g>

        {/* Intermediate Neighborhood Hub Pin */}
        <g transform="translate(265, 135)">
          <circle r="13" fill="#EC4899" opacity="0.18" />
          <circle r="7" fill="#EC4899" stroke="#FFFFFF" strokeWidth="2" />
        </g>
        <g transform="translate(185, 160)">
          <rect x="0" y="-11" width="154" height="20" rx="10" fill="#FFFFFF" opacity="0.94" />
          <text x="77" y="2.5" textAnchor="middle" className="fill-slate-800 text-[10px] font-bold">
            {routeName.length > 22 ? `${routeName.slice(0, 22)}…` : routeName}
          </text>
        </g>

        {/* Live Auto Marker Pin (with pulse ring) */}
        <g transform="translate(488, 124)">
          <circle r="22" fill="#1A73E8" opacity="0.16" />
          <circle r="13" fill="#1A73E8" stroke="#FFFFFF" strokeWidth="3" />
          <circle r="4" fill="#FFFFFF" />
        </g>

        {/* Map Street Labels */}
        <text x="315" y="76" className="fill-slate-400 text-[9px] font-semibold tracking-wider uppercase">
          12th Main Corridor
        </text>
        <text x="485" y="252" className="fill-slate-400 text-[9px] font-semibold tracking-wider uppercase">
          East Auto Hub
        </text>
      </svg>

      {/* Bottom privacy/telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE6F0] bg-white/95 px-4 py-2 text-[11px] text-slate-500">
        <span>
          Privacy Guard: <strong className="text-slate-700">Location streams only during active auto rides</strong>
        </span>
        <span className="font-mono text-[10px] text-slate-400">
          Driver App Sync · 127.0.0.1:8082
        </span>
      </div>
    </div>
  );
}
