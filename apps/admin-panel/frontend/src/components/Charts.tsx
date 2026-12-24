'use client';

import React, { useState } from 'react';
import type { AnalyticsDayPoint } from '@/lib/api-client';

export function AutoRideOverviewChart({
  series,
  range,
  onRangeChange,
}: {
  series: AnalyticsDayPoint[];
  range: '7d' | '30d' | '90d';
  onRangeChange: (next: '7d' | '30d' | '90d') => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const visibleData =
    series.length > 14 ? series.slice(series.length - 14) : series;
  const hasAnyActivity = visibleData.some(
    (d) => d.totalRides > 0 || d.completedRides > 0,
  );
  const maxVal = Math.max(...visibleData.map((d) => d.totalRides), 4);
  const niceMax = Math.ceil(maxVal / 4) * 4;

  const width = 560;
  const height = 215;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const count = Math.max(visibleData.length, 2);
  const getX = (i: number) =>
    visibleData.length <= 1 ? padL + plotW / 2 : padL + (i / (count - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (val / niceMax) * plotH;

  const totalLine = visibleData
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.totalRides).toFixed(1)}`)
    .join(' ');
  const totalArea =
    visibleData.length > 0
      ? `${totalLine} L ${getX(visibleData.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const completedLine = visibleData
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.completedRides).toFixed(1)}`)
    .join(' ');
  const completedArea =
    visibleData.length > 0
      ? `${completedLine} L ${getX(visibleData.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#26043A]">Auto Ride Overview</h2>
          <p className="text-[11px] text-slate-400">
            Live database count of scheduled/active vs completed auto rides
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#26043A]" />
              Total Rides
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#00C853]" />
              Completed
            </span>
          </div>
          <select
            aria-label="Timeframe"
            value={range}
            onChange={(e) => onRangeChange(e.target.value as '7d' | '30d' | '90d')}
            className="rounded-full border border-[#E5E7EB] bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 focus:border-[#26043A] focus:outline-none"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        {visibleData.length === 0 ? (
          <div className="flex h-[215px] items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
            Waiting for analytics response...
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[215px] w-full select-none"
            role="img"
            aria-label="Auto Ride Overview live chart"
          >
            <defs>
              <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#26043A" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#26043A" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00C853" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#00C853" stopOpacity="0.01" />
              </linearGradient>
            </defs>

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

            {totalArea && <path d={totalArea} fill="url(#totalGrad)" />}
            {completedArea && <path d={completedArea} fill="url(#completedGrad)" />}

            {totalLine && (
              <path
                d={totalLine}
                fill="none"
                stroke="#26043A"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {completedLine && (
              <path
                d={completedLine}
                fill="none"
                stroke="#00C853"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {visibleData.map((d, i) => {
              const cx = getX(i);
              const cyTotal = getY(d.totalRides);
              const cyComp = getY(d.completedRides);
              const isHovered = hoveredIdx === i;
              const showLabel =
                visibleData.length <= 7 ||
                i === 0 ||
                i === Math.floor(visibleData.length / 2) ||
                i === visibleData.length - 1;

              return (
                <g
                  key={d.date}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={cx - 18}
                    y={padT}
                    width={36}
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
                    cy={cyTotal}
                    r={isHovered ? 4.5 : 3}
                    fill="#FFFFFF"
                    stroke="#26043A"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx={cx}
                    cy={cyComp}
                    r={isHovered ? 4.5 : 3}
                    fill="#FFFFFF"
                    stroke="#00C853"
                    strokeWidth="2.2"
                  />
                  {showLabel && (
                    <text
                      x={cx}
                      y={height - 8}
                      textAnchor="middle"
                      className={`text-[10px] font-medium ${
                        isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-400'
                      }`}
                    >
                      {d.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        {!hasAnyActivity && visibleData.length > 0 && (
          <div className="pointer-events-none absolute inset-x-10 top-6 flex justify-center">
            <span className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-500 shadow-sm">
              0 rides recorded in this window (live database metric)
            </span>
          </div>
        )}

        {hoveredIdx !== null && visibleData[hoveredIdx] && (
          <div className="pointer-events-none absolute right-4 top-2 rounded-xl border border-[#E5E7EB] bg-white/95 px-3 py-1.5 text-[11px] shadow-md backdrop-blur">
            <p className="font-bold text-[#26043A]">{visibleData[hoveredIdx].date}</p>
            <p className="text-[#26043A]">
              Total Rides: <strong>{visibleData[hoveredIdx].totalRides}</strong>
            </p>
            <p className="text-[#00A844]">
              Completed: <strong>{visibleData[hoveredIdx].completedRides}</strong>
            </p>
            <p className="text-amber-600">
              Incidents: <strong>{visibleData[hoveredIdx].incidentCount}</strong>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function PerformanceTrendBarChart({
  series,
}: {
  series: AnalyticsDayPoint[];
}) {
  const bars = series.length > 14 ? series.slice(series.length - 14) : series;
  const maxVal = Math.max(
    ...bars.map((b) => Math.max(b.totalRides, b.completedRides, b.incidentCount)),
    4,
  );
  const niceMax = Math.ceil(maxVal / 4) * 4;

  const width = 500;
  const height = 210;
  const padL = 34;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const groupW = bars.length > 0 ? plotW / bars.length : plotW;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-[#26043A]">Ride &amp; Incident Trend</h3>
          <p className="text-[11px] text-slate-400">
            Daily rides vs reported incidents from live database
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#26043A]" />
            Rides
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
            Incidents
          </span>
        </div>
      </div>

      {bars.length === 0 ? (
        <div className="flex h-[210px] items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
          No trend data loaded yet.
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[210px] w-full select-none"
          role="img"
          aria-label="Ride and Incident Trend bar chart"
        >
          {yTicks.map((t) => {
            const y = padT + plotH - (t / niceMax) * plotH;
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
            const rideH = b.totalRides > 0 ? Math.max(4, (b.totalRides / niceMax) * plotH) : 0;
            const incH = b.incidentCount > 0 ? Math.max(4, (b.incidentCount / niceMax) * plotH) : 0;
            const showLabel =
              bars.length <= 7 ||
              i === 0 ||
              i === Math.floor(bars.length / 2) ||
              i === bars.length - 1;

            return (
              <g key={b.date}>
                {rideH > 0 && (
                  <rect
                    x={xBase}
                    y={padT + plotH - rideH}
                    width={barW}
                    height={rideH}
                    rx="3"
                    fill="#26043A"
                  />
                )}
                {incH > 0 && (
                  <rect
                    x={xBase + barW + 2.5}
                    y={padT + plotH - incH}
                    width={Math.max(5, barW * 0.6)}
                    height={incH}
                    rx="2.5"
                    fill="#F59E0B"
                  />
                )}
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
      )}
    </div>
  );
}

export function OnTimeDonutGauge({
  completionRatePercent,
  completedCount,
  totalCount,
}: {
  completionRatePercent: number | null;
  completedCount: number;
  totalCount: number;
}) {
  const effective = completionRatePercent ?? 0;
  const clamped = Math.max(0, Math.min(100, effective));
  const incomplete = totalCount > 0 ? Number((100 - clamped).toFixed(1)) : 0;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
      <div>
        <h3 className="text-sm font-bold text-[#26043A]">Ride Completion</h3>
        <p className="text-[11px] text-slate-400">
          Live ratio of completed vs active/planned rides
        </p>
      </div>

      <div className="my-3 flex items-center justify-center">
        <div className="relative h-40 w-40">
          <svg
            viewBox="0 0 150 150"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={
              completionRatePercent !== null
                ? `Ride completion ${clamped}%`
                : 'No rides recorded yet'
            }
          >
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={totalCount > 0 ? '#FEF3C7' : '#F1F5F9'}
              strokeWidth="16"
            />
            {totalCount > 0 && (
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#00C853"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-extrabold tracking-tight text-[#26043A]">
              {completionRatePercent !== null ? `${clamped.toFixed(1)}%` : '—'}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {totalCount > 0
                ? `${completedCount}/${totalCount} rides`
                : 'No rides yet'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 border-t border-slate-100 pt-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#00C853]" />
          <span className="text-slate-600">
            Completed{' '}
            <strong className="text-[#26043A]">
              {totalCount > 0 ? `${clamped.toFixed(1)}%` : '0%'}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
          <span className="text-slate-600">
            In Progress/Planned{' '}
            <strong className="text-[#26043A]">{incomplete}%</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
