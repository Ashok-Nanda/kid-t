'use client';

import React from 'react';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  badges,
  actions,
  meta,
  className = '',
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-3 border-b border-[#E8E8E4] pb-4 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="min-w-0 space-y-1.5">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumbs items={breadcrumbs} />
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="truncate text-[22px] font-bold leading-tight tracking-[-0.02em] text-[#111315]">
            {title}
          </h2>
          {badges}
        </div>
        {subtitle && (
          <p className="max-w-2xl text-[13px] leading-snug text-[#5C626B]">
            {subtitle}
          </p>
        )}
        {meta && (
          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] font-medium text-[#8C939D] tabular-nums">
            {meta}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
