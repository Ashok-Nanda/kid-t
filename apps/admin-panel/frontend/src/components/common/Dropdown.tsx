'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDownIcon } from '@/components/Icons';

export interface DropdownItem {
  label: string;
  value: string;
}

export function DropdownSelect({
  label,
  value,
  options,
  onChange,
  className = '',
}: {
  label: string;
  value: string;
  options: DropdownItem[];
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-[#E8E8E4] bg-white pl-3 pr-8 text-xs font-medium text-[#111315] transition hover:border-[#D4D4CE] focus:border-[#26043A] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C939D]" />
    </div>
  );
}

export interface ActionMenuItem {
  key: string;
  label: string;
  onClick: () => void;
  tone?: 'default' | 'danger' | 'success';
  disabled?: boolean;
}

export function ActionDropdown({
  label = 'Actions',
  items,
  align = 'right',
}: {
  label?: string;
  items: ActionMenuItem[];
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E8E8E4] bg-white px-2.5 text-xs font-medium text-[#111315] transition hover:bg-[#F7F7F5]"
      >
        <span>{label}</span>
        <ChevronDownIcon className="h-3.5 w-3.5 text-[#8C939D]" />
      </button>
      {open && (
        <div
          className={`absolute z-30 mt-1.5 min-w-[168px] rounded-xl border border-[#E8E8E4] bg-white p-1 shadow-lg ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                item.tone === 'danger'
                  ? 'text-[#DC2626] hover:bg-rose-50'
                  : item.tone === 'success'
                    ? 'text-[#16A34A] hover:bg-emerald-50'
                    : 'text-[#111315] hover:bg-[#F7F7F5]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
