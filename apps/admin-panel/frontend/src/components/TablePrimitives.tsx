'use client';

import React from 'react';
import { SearchIcon } from './Icons';

const AVATAR_PALETTES = [
  'bg-sky-100 text-sky-700 ring-sky-200/70',
  'bg-emerald-100 text-emerald-700 ring-emerald-200/70',
  'bg-amber-100 text-amber-700 ring-amber-200/70',
  'bg-violet-100 text-violet-700 ring-violet-200/70',
  'bg-rose-100 text-rose-700 ring-rose-200/70',
  'bg-teal-100 text-teal-700 ring-teal-200/70',
  'bg-indigo-100 text-indigo-700 ring-indigo-200/70',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getPaletteIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }
  return Math.abs(hash) % AVATAR_PALETTES.length;
}

export function AvatarBadge({
  name,
  size = 'sm',
}: {
  name: string;
  size?: 'xs' | 'sm' | 'md';
}) {
  const palette = AVATAR_PALETTES[getPaletteIndex(name)];
  const dims =
    size === 'xs'
      ? 'h-7 w-7 text-[10px]'
      : size === 'md'
        ? 'h-9 w-9 text-xs'
        : 'h-8 w-8 text-[11px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ${dims} ${palette}`}
    >
      {getInitials(name)}
    </span>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const upper = value.toUpperCase();
  const isPositive =
    upper === 'ACTIVE' ||
    upper === 'APPROVED' ||
    upper === 'VERIFIED' ||
    upper === 'ON ROUTE' ||
    upper === 'PUBLISHED' ||
    upper === 'RESOLVED' ||
    upper === 'SUBSCRIBED' ||
    upper === 'LIVE' ||
    upper === 'SUCCESS';
  const isCompleted = upper === 'COMPLETED' || upper === 'CLOSED';
  const isWarning =
    upper === 'PENDING' ||
    upper === 'PLANNED' ||
    upper === 'ARRIVING SOON' ||
    upper === 'MAINTENANCE' ||
    upper === 'ACKNOWLEDGED' ||
    upper === 'IN_PROGRESS' ||
    upper === 'WAITING_ON_USER' ||
    upper === 'WAITING_FOR_SUBSCRIPTION' ||
    upper === 'STALE' ||
    upper === 'HIGH';
  const isNeutral = upper === 'NORMAL' || upper === 'LOW' || upper === 'UNAVAILABLE';

  const cls = isPositive
    ? 'bg-[#E6FBF0] text-[#059669] border-[#00C853]/30'
    : isCompleted
      ? 'bg-[#F3E8FF] text-[#26043A] border-[#A855F7]/30'
      : isWarning
        ? 'bg-amber-50 text-amber-700 border-amber-200/80'
        : isNeutral
          ? 'bg-slate-100 text-slate-700 border-slate-200'
          : 'bg-rose-50 text-rose-700 border-rose-200/80';

  const formatted = value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${cls}`}
    >
      {formatted}
    </span>
  );
}

export interface FilterOption {
  label: string;
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (val: string) => void;
}

export function TableFilterBar({
  filters = [],
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
}: {
  filters?: FilterOption[];
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      {filters.map((f) => (
        <div key={f.label} className="relative">
          <select
            aria-label={f.label}
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
            className="h-9 cursor-pointer appearance-none rounded-full border border-[#E5E7EB] bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 focus:border-[#26043A] focus:outline-none"
          >
            {f.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
            ▾
          </span>
        </div>
      ))}

      <div className="relative min-w-[220px] flex-1 max-w-sm">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-9 w-full rounded-full border border-[#E5E7EB] bg-slate-50/70 pl-8 pr-3.5 text-xs text-slate-800 placeholder:text-slate-400 transition focus:border-[#26043A] focus:bg-white focus:outline-none"
        />
      </div>
    </div>
  );
}

export function TablePaginationFooter({
  totalItems,
  page,
  pageSize,
  onPageChange,
}: {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, i) => i + 1,
  );

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
      <span>
        Showing{' '}
        <strong className="font-semibold text-slate-700">
          {startIdx}–{endIdx}
        </strong>{' '}
        of <strong className="font-semibold text-slate-700">{totalItems}</strong>
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          ‹
        </button>
        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`flex h-7 min-w-[28px] items-center justify-center rounded-full px-2 text-xs font-semibold transition ${
              num === safePage
                ? 'bg-[#26043A] text-white shadow-sm'
                : 'border border-transparent text-slate-600 hover:bg-slate-100'
            }`}
          >
            {num}
          </button>
        ))}
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          ›
        </button>
      </div>
    </div>
  );
}
