'use client';

import React from 'react';
import { SearchIcon } from './Icons';

const AVATAR_PALETTES = [
  'bg-[#F4EEF8] text-[#26043A] ring-[#E8E8E4]',
  'bg-emerald-50 text-[#15803D] ring-emerald-200/80',
  'bg-amber-50 text-[#B45309] ring-amber-200/80',
  'bg-sky-50 text-sky-700 ring-sky-200/80',
  'bg-[#F1F1EE] text-[#111315] ring-[#E8E8E4]',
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
      ? 'h-6 w-6 text-[10px]'
      : size === 'md'
        ? 'h-9 w-9 text-xs'
        : 'h-7 w-7 text-[11px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-inset ${dims} ${palette}`}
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
    upper === 'SUCCESS' ||
    upper === 'HEALTHY';
  const isLivePulse =
    upper === 'LIVE' || upper === 'ON ROUTE' || upper === 'ACTIVE';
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
    upper === 'ACTION_REQUIRED' ||
    upper === 'ATTENTION_REQUIRED' ||
    upper === 'WARNING' ||
    upper === 'STALE' ||
    upper === 'HIGH';
  const isNeutral =
    upper === 'NORMAL' ||
    upper === 'LOW' ||
    upper === 'UNAVAILABLE' ||
    upper === 'DRAFT';

  const containerCls = isPositive
    ? 'border-emerald-200/80 bg-emerald-50/60 text-[#15803D]'
    : isCompleted
      ? 'border-[#26043A]/15 bg-[#F4EEF8] text-[#26043A]'
      : isWarning
        ? 'border-amber-200/80 bg-amber-50/60 text-[#B45309]'
        : isNeutral
          ? 'border-[#E8E8E4] bg-[#F7F7F5] text-[#5C626B]'
          : 'border-rose-200/80 bg-rose-50/60 text-[#B91C1C]';

  const dotCls = isPositive
    ? 'bg-[#16A34A]'
    : isCompleted
      ? 'bg-[#26043A]'
      : isWarning
        ? 'bg-[#D97706]'
        : isNeutral
          ? 'bg-[#8C939D]'
          : 'bg-[#DC2626]';

  const formatted = value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight tabular-nums ${containerCls}`}
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0">
        {isLivePulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${dotCls}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${dotCls}`} />
      </span>
      <span>{formatted}</span>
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
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {filters.map((f) => (
        <div key={f.label} className="relative">
          <select
            aria-label={f.label}
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
            className="h-9 cursor-pointer appearance-none rounded-lg border border-[#E8E8E4] bg-white pl-3 pr-8 text-xs font-medium text-[#111315] transition hover:border-[#D4D4CE] focus:border-[#26043A] focus:outline-none"
          >
            {f.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-[#8C939D]">
            ▾
          </span>
        </div>
      ))}

      <div className="relative min-w-[220px] max-w-sm flex-1">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C939D]" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-[#F7F7F5]/60 pl-8 pr-3 text-xs text-[#111315] placeholder:text-[#8C939D] transition focus:border-[#26043A] focus:bg-white focus:outline-none"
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

  const windowStart = Math.max(1, Math.min(safePage - 2, totalPages - 4));
  const windowEnd = Math.min(totalPages, windowStart + 4);
  const pageNumbers: number[] = [];
  for (let p = windowStart; p <= windowEnd; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E8E4] pt-3.5 text-xs text-[#5C626B] tabular-nums">
      <span>
        Showing{' '}
        <strong className="font-semibold text-[#111315]">
          {startIdx}–{endIdx}
        </strong>{' '}
        of <strong className="font-semibold text-[#111315]">{totalItems}</strong>
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          className="flex h-7 px-2 items-center justify-center rounded-md border border-[#E8E8E4] bg-white text-[11px] font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="First page"
        >
          «
        </button>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E8E8E4] bg-white text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          ‹
        </button>
        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`flex h-7 min-w-[28px] items-center justify-center rounded-md px-2 text-xs font-semibold transition ${
              num === safePage
                ? 'bg-[#26043A] text-white'
                : 'border border-transparent text-[#5C626B] hover:bg-[#F7F7F5] hover:text-[#111315]'
            }`}
          >
            {num}
          </button>
        ))}
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E8E8E4] bg-white text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          ›
        </button>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(totalPages)}
          className="flex h-7 px-2 items-center justify-center rounded-md border border-[#E8E8E4] bg-white text-[11px] font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Last page"
        >
          »
        </button>
      </div>
    </div>
  );
}
