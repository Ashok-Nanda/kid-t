'use client';

import React, { useState } from 'react';

interface RidePoint {
  day: string;
  completed: number;
  onTime: number;
}

export function AutoRideOverviewChart({
  totalJourneys,
  activeRides,
}: {
  totalJourneys: number;
  activeRides: number;
}) {
  const [range, setRange] = useState<'week' | 'last'>('week');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Scale gracefully around live operational counts while keeping the chart crisp
  const scale = Math.max(1, Math.round((totalJourneys + activeRides * 2) / 4));
  const data: RidePoint[] =
    range === 'week'
      ? [
          { day: 'Mon', completed: 48 * scale, onTime: 44 * scale },
          { day: 'Tue', completed: 52 * scale, onTime: 49 * scale },
          { day: 'Wed', completed: 46 * scale, onTime: 43 * scale },
          { day: 'Thu', completed: 49 * scale, onTime: 45 * scale },
          { day: 'Fri', completed: 58 * scale, onTime: 55 * scale },
          { day: 'Sat', completed: 54 * scale, onTime: 51 * scale },
          { day: 'Sun', completed: 42 * scale, onTime: 40 * scale },
        ]
      : [
          { day: 'Mon', completed: 44 * scale, onTime: 41 * scale },
          { day: 'Tue', completed: 47 * scale, onTime: 44 * scale },
          { day: 'Wed', completed: 51 * scale, onTime: 48 * scale },
          { day: 'Thu', completed: 45 * scale, onTime: 42 * scale },
          { day: 'Fri', completed: 53 * scale, onTime: 49 * scale },
          { day: 'Sat', completed: 48 * scale, onTime: 46 * scale },
          { day: 'Sun', completed: 38 * scale, onTime: 36 * scale },
        ];

  const maxVal = Math.max(...data.map((d) => d.completed), 60);
  const niceMax = Math.ceil(maxVal / 25) * 25;

  const width = 560;
  const height = 215;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getX = (i: number) => padL + (i / (data.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (val / niceMax) * plotH;

  const completedLine = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.completed).toFixed(1)}`)
    .join(' ');
  const completedArea = `${completedLine} L ${getX(data.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const onTimeLine = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.onTime).toFixed(1)}`)
    .join(' ');
  const onTimeArea = `${onTimeLine} L ${getX(data.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.33, 0.66, 1].map((t) => Math.round(niceMax * t));

  return (
    <div className="rounded-2xl border border-[#E5ECF3] bg-white p-5 shadow-card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Auto Ride Overview</h2>
          <p className="text-[11px] text-slate-400">
            Daily completed auto rides vs on-time pickups
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1A73E8]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#14B8A6]" />
              On Time
            </span>
          </div>
          <select
            aria-label="Timeframe"
            value={range}
            onChange={(e) => setRange(e.target.value as 'week' | 'last')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 focus:border-[#1A73E8] focus:outline-none"
          >
            <option value="week">This Week</option>
            <option value="last">Last Week</option>
          </select>
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[215px] w-full select-none"
          role="img"
          aria-label="Auto Ride Overview weekly area chart"
        >
          <defs>
            <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1A73E8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1A73E8" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="onTimeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#E8EEF5"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Areas */}
          <path d={completedArea} fill="url(#completedGrad)" />
          <path d={onTimeArea} fill="url(#onTimeGrad)" />

          {/* Lines */}
          <path
            d={completedLine}
            fill="none"
            stroke="#1A73E8"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={onTimeLine}
            fill="none"
            stroke="#14B8A6"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive Hover Column + Dots */}
          {data.map((d, i) => {
            const cx = getX(i);
            const cyComp = getY(d.completed);
            const cyOn = getY(d.onTime);
            const isHovered = hoveredIdx === i;

            return (
              <g
                key={d.day}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={cx - 24}
                  y={padT}
                  width={48}
                  height={plotH}
                  fill="transparent"
                />
                {isHovered && (
                  <line
                    x1={cx}
                    y1={padT}
                    x2={cx}
                    y2={padT + plotH}
                    stroke="#CBD5E1"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cyComp}
                  r={isHovered ? 4.5 : 3}
                  fill="#FFFFFF"
                  stroke="#1A73E8"
                  strokeWidth="2.2"
                />
                <circle
                  cx={cx}
                  cy={cyOn}
                  r={isHovered ? 4.5 : 3}
                  fill="#FFFFFF"
                  stroke="#14B8A6"
                  strokeWidth="2.2"
                />
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  className={`text-[10.5px] font-medium ${
                    isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-400'
                  }`}
                >
                  {d.day}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && (
          <div className="pointer-events-none absolute right-4 top-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] shadow-md backdrop-blur">
            <p className="font-bold text-slate-900">{data[hoveredIdx].day}</p>
            <p className="text-[#1A73E8]">
              Completed: <strong>{data[hoveredIdx].completed}</strong>
            </p>
            <p className="text-[#0D9488]">
              On Time: <strong>{data[hoveredIdx].onTime}</strong>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function PerformanceTrendBarChart() {
  const bars = [
    { label: 'Dec 1', onTime: 84, delayed: 4 },
    { label: 'Dec 2', onTime: 88, delayed: 3 },
    { label: 'Dec 3', onTime: 91, delayed: 2 },
    { label: 'Dec 4', onTime: 86, delayed: 5 },
    { label: 'Dec 5', onTime: 90, delayed: 3 },
    { label: 'Dec 6', onTime: 82, delayed: 4 },
    { label: 'Dec 8', onTime: 93, delayed: 2 },
    { label: 'Dec 9', onTime: 89, delayed: 3 },
    { label: 'Dec 10', onTime: 95, delayed: 2 },
    { label: 'Dec 11', onTime: 92, delayed: 4 },
    { label: 'Dec 13', onTime: 87, delayed: 3 },
    { label: 'Dec 15', onTime: 94, delayed: 2 },
  ];

  const width = 500;
  const height = 210;
  const padL = 34;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const groupW = plotW / bars.length;

  const yTicks = [0, 25, 50, 75, 100];

  return (
    <div className="rounded-2xl border border-[#E5ECF3] bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Performance Trend</h3>
          <p className="text-[11px] text-slate-400">
            Daily on-time vs delayed auto rides (%)
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1A73E8]" />
            On Time
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
            Delayed
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[210px] w-full select-none"
        role="img"
        aria-label="Performance Trend bar chart"
      >
        {yTicks.map((t) => {
          const y = padT + plotH - (t / 100) * plotH;
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#E8EEF5"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {t}
              </text>
            </g>
          );
        })}

        {bars.map((b, i) => {
          const xBase = padL + i * groupW + groupW * 0.2;
          const barW = Math.min(13, groupW * 0.36);
          const onTimeH = (b.onTime / 100) * plotH;
          const delayedH = Math.max(4, (b.delayed / 100) * plotH * 2.2);
          const showLabel = i === 0 || i === 6 || i === bars.length - 1;

          return (
            <g key={b.label}>
              <rect
                x={xBase}
                y={padT + plotH - onTimeH}
                width={barW}
                height={onTimeH}
                rx="3"
                fill="#1A73E8"
              />
              <rect
                x={xBase + barW + 2.5}
                y={padT + plotH - delayedH}
                width={Math.max(5, barW * 0.55)}
                height={delayedH}
                rx="2.5"
                fill="#F59E0B"
              />
              {showLabel && (
                <text
                  x={xBase + barW}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-medium"
                >
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function OnTimeDonutGauge({
  onTimePercent = 98.2,
}: {
  onTimePercent?: number;
}) {
  const clamped = Math.max(0, Math.min(100, onTimePercent));
  const delayed = Number((100 - clamped).toFixed(1));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E5ECF3] bg-white p-5 shadow-card">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Route Performance</h3>
        <p className="text-[11px] text-slate-400">
          Verified auto-ride punctuality ratio
        </p>
      </div>

      <div className="my-3 flex items-center justify-center">
        <div className="relative h-40 w-40">
          <svg
            viewBox="0 0 150 150"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`On-time performance ${clamped}%`}
          >
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="16"
            />
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke="#1A73E8"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">
              {clamped.toFixed(1)}%
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              On Time
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 border-t border-slate-100 pt-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#1A73E8]" />
          <span className="text-slate-600">
            On Time <strong className="text-slate-900">{clamped.toFixed(1)}%</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
          <span className="text-slate-600">
            Delayed <strong className="text-slate-900">{delayed}%</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
