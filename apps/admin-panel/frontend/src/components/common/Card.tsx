'use client';

import React from 'react';

export function SectionCard({
  title,
  subtitle,
  badge,
  actions,
  children,
  className = '',
  bodyClassName = '',
  dividedHeader = false,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  dividedHeader?: boolean;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#E8E8E4] bg-white p-5 ${className}`}
    >
      {(title || subtitle || actions || badge) && (
        <div
          className={`mb-4 flex flex-wrap items-start justify-between gap-3 ${
            dividedHeader ? 'border-b border-[#E8E8E4] pb-3.5' : ''
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {title && (
                <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#111315]">
                  {title}
                </h2>
              )}
              {badge}
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#5C626B]">{subtitle}</p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          )}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  delta,
  icon,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  delta?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: 'default' | 'emerald' | 'amber' | 'rose' | 'plum';
  onClick?: () => void;
}) {
  const dotCls =
    tone === 'emerald'
      ? 'bg-[#16A34A]'
      : tone === 'amber'
        ? 'bg-[#D97706]'
        : tone === 'rose'
          ? 'bg-[#DC2626]'
          : tone === 'plum'
            ? 'bg-[#26043A]'
            : 'bg-[#8C939D]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group w-full rounded-2xl border border-[#E8E8E4] bg-white p-4 text-left transition ${
        onClick
          ? 'cursor-pointer hover:border-[#D0D0C8] hover:bg-[#F7F7F5]/60'
          : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#5C626B]">
          <span className={`h-1.5 w-1.5 rounded-full ${dotCls}`} />
          <span>{label}</span>
        </span>
        {icon && (
          <span className="text-[#8C939D] transition group-hover:text-[#111315]">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <div className="text-[26px] font-bold leading-none tracking-tight text-[#111315] tabular-nums">
          {value}
        </div>
        {delta && (
          <span className="rounded-full border border-[#E8E8E4] bg-[#F7F7F5] px-2 py-0.5 text-[10px] font-semibold text-[#5C626B] tabular-nums">
            {delta}
          </span>
        )}
      </div>
      {hint && (
        <p className="mt-2 truncate text-[11.5px] text-[#5C626B] tabular-nums">
          {hint}
        </p>
      )}
    </Tag>
  );
}

export function MetricStrip({
  columns = 4,
  children,
  className = '',
}: {
  columns?: 2 | 3 | 4;
  children: React.ReactNode;
  className?: string;
}) {
  const colsCls =
    columns === 2
      ? 'sm:grid-cols-2'
      : columns === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className={`grid grid-cols-1 gap-4 ${colsCls} ${className}`}>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E8E8E4] bg-[#F7F7F5]/60 px-6 py-10 text-center">
      {icon && <div className="mb-2.5 text-[#8C939D]">{icon}</div>}
      <p className="text-sm font-semibold text-[#111315]">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-[#5C626B]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
