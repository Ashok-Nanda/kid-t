'use client';

import React from 'react';
import { SearchIcon, XIcon } from '@/components/Icons';
import { DropdownSelect, type DropdownItem } from './Dropdown';

export interface FilterConfig {
  label: string;
  value: string;
  options: DropdownItem[];
  onChange: (value: string) => void;
}

export interface QuickFilterChip {
  key: string;
  label: string;
  count?: number;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative min-w-[220px] max-w-sm flex-1 ${className}`}>
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C939D]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-[#F7F7F5]/70 pl-8 pr-8 text-xs text-[#111315] placeholder:text-[#8C939D] transition focus:border-[#26043A] focus:bg-white focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#8C939D] hover:bg-[#ECECE8] hover:text-[#111315]"
        >
          <XIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function FilterBar({
  filters = [],
  quickFilters,
  activeQuickFilter,
  onQuickFilterChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  rightSlot,
}: {
  filters?: FilterConfig[];
  quickFilters?: QuickFilterChip[];
  activeQuickFilter?: string;
  onQuickFilterChange?: (key: string) => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  rightSlot?: React.ReactNode;
}) {
  const hasActiveFilter =
    Boolean(searchValue.trim()) ||
    filters.some((f) => f.value !== 'ALL' && f.value !== '') ||
    Boolean(activeQuickFilter && activeQuickFilter !== 'ALL');

  function handleResetAll() {
    onSearchChange('');
    filters.forEach((f) => {
      const defaultOpt =
        f.options.find((o) => o.value === 'ALL')?.value ??
        f.options[0]?.value ??
        '';
      f.onChange(defaultOpt);
    });
    if (onQuickFilterChange) {
      onQuickFilterChange('ALL');
    }
  }

  return (
    <div className="mb-4 space-y-2.5">
      {quickFilters && quickFilters.length > 0 && onQuickFilterChange && (
        <div className="flex flex-wrap items-center gap-1.5">
          {quickFilters.map((chip) => {
            const active = activeQuickFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => onQuickFilterChange(chip.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition tabular-nums ${
                  active
                    ? 'border-[#26043A] bg-[#26043A] text-white'
                    : 'border-[#E8E8E4] bg-white text-[#5C626B] hover:bg-[#F7F7F5] hover:text-[#111315]'
                }`}
              >
                <span>{chip.label}</span>
                {chip.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F1F1EE] text-[#5C626B]'
                    }`}
                  >
                    {chip.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {filters.map((f) => (
            <DropdownSelect
              key={f.label}
              label={f.label}
              value={f.value}
              options={f.options}
              onChange={f.onChange}
            />
          ))}
          <SearchInput
            value={searchValue}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E8E8E4] bg-white px-2.5 text-xs font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315]"
            >
              <XIcon className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
        {rightSlot && (
          <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>
        )}
      </div>
    </div>
  );
}
