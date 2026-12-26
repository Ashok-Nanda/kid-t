'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRightIcon, HomeIcon } from '@/components/Icons';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export function Breadcrumbs({
  items,
  showHomeIcon = true,
  trailing,
  className = '',
}: {
  items: BreadcrumbItem[];
  showHomeIcon?: boolean;
  trailing?: React.ReactNode;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex min-w-0 flex-wrap items-center gap-1.5 text-xs ${className}`}
    >
      {items.map((item, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === items.length - 1;

        const inner = (
          <span className="inline-flex items-center gap-1.5 truncate">
            {isFirst && showHomeIcon && (
              <HomeIcon className="h-3.5 w-3.5 shrink-0 text-[#8C939D]" />
            )}
            <span className="truncate">{item.label}</span>
          </span>
        );

        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && (
              <ChevronRightIcon className="h-3 w-3 shrink-0 text-[#8C939D]" />
            )}
            {isLast ? (
              <span
                aria-current="page"
                className="inline-flex max-w-[220px] items-center rounded-md bg-[#F7F7F5] px-2 py-0.5 font-semibold text-[#111315] ring-1 ring-inset ring-[#E8E8E4]"
              >
                {inner}
              </span>
            ) : item.href ? (
              <Link
                href={item.href}
                className="inline-flex max-w-[160px] items-center rounded-md px-1.5 py-0.5 font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315]"
              >
                {inner}
              </Link>
            ) : item.onClick ? (
              <button
                type="button"
                onClick={item.onClick}
                className="inline-flex max-w-[160px] items-center rounded-md px-1.5 py-0.5 font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315]"
              >
                {inner}
              </button>
            ) : (
              <span className="inline-flex max-w-[160px] items-center px-1.5 py-0.5 font-medium text-[#5C626B]">
                {inner}
              </span>
            )}
          </React.Fragment>
        );
      })}
      {trailing && <div className="ml-1 flex items-center">{trailing}</div>}
    </nav>
  );
}
