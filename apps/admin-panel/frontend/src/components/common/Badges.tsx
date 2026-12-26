'use client';

import React from 'react';

export type BadgeTone =
  | 'neutral'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

const TONE_STYLES: Record<
  BadgeTone,
  { container: string; dot: string }
> = {
  neutral: {
    container: 'border-[#E8E8E4] bg-[#F7F7F5] text-[#5C626B]',
    dot: 'bg-[#8C939D]',
  },
  brand: {
    container: 'border-[#26043A]/20 bg-[#F4EEF8] text-[#26043A]',
    dot: 'bg-[#26043A]',
  },
  success: {
    container: 'border-emerald-200/80 bg-emerald-50/70 text-[#15803D]',
    dot: 'bg-[#16A34A]',
  },
  warning: {
    container: 'border-amber-200/80 bg-amber-50/70 text-[#B45309]',
    dot: 'bg-[#D97706]',
  },
  danger: {
    container: 'border-rose-200/80 bg-rose-50/70 text-[#B91C1C]',
    dot: 'bg-[#DC2626]',
  },
  info: {
    container: 'border-sky-200/80 bg-sky-50/70 text-sky-700',
    dot: 'bg-sky-500',
  },
};

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  pulse = false,
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}) {
  const style = TONE_STYLES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight tabular-nums ${style.container} ${className}`}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          {pulse && (
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${style.dot}`}
            />
          )}
          <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${style.dot}`} />
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}

export function CountBadge({
  count,
  tone = 'neutral',
}: {
  count: number;
  tone?: BadgeTone;
}) {
  const style = TONE_STYLES[tone];
  return (
    <span
      className={`inline-flex min-w-[20px] items-center justify-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${style.container}`}
    >
      {count}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const upper = role.toUpperCase();
  const tone: BadgeTone = upper.includes('ADMIN')
    ? 'brand'
    : upper.includes('SUPPORT')
      ? 'success'
      : upper.includes('SAFETY')
        ? 'warning'
        : 'neutral';

  return (
    <Badge tone={tone} dot>
      {role.replace(/_/g, ' ')}
    </Badge>
  );
}
