'use client';

import React from 'react';

export interface GooglePlayBadgeProps {
  /** Destination URL (Play Store listing or local app preview) */
  href: string;
  /** App label shown alongside the Play Store badge (e.g., "Parent App" or "Driver App") */
  appLabel: string;
  /** Optional subtitle override (defaults to "GET IT ON") */
  eyebrow?: string;
  /** Compact size for footers or tight bars */
  size?: 'sm' | 'md';
  /** Full-width stretch option for pricing/referral cards */
  fullWidth?: boolean;
  className?: string;
}

/**
 * Crisp Google Play Store download badge button with the official 4-color Play triangle mark.
 */
export function GooglePlayBadge({
  href,
  appLabel,
  eyebrow = 'GET IT ON',
  size = 'md',
  fullWidth = false,
  className = '',
}: GooglePlayBadgeProps) {
  const isSmall = size === 'sm';

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Get ${appLabel} on Google Play`}
      className={`group inline-flex items-center justify-center gap-3 rounded-xl border border-white/20 bg-[#0B0F17] text-left text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:border-[#00C853]/70 hover:bg-[#141A26] hover:shadow-lg ${
        isSmall ? 'min-h-[44px] px-3.5 py-2' : 'min-h-[52px] px-4 py-2.5'
      } ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {/* Official 4-color Google Play Triangle SVG */}
      <svg
        viewBox="0 0 28 31"
        aria-hidden="true"
        className={`shrink-0 transition-transform duration-200 group-hover:scale-105 ${
          isSmall ? 'h-6 w-6' : 'h-7 w-7'
        }`}
      >
        <path
          d="M1.1 0.9C0.6 1.4 0.3 2.2 0.3 3.2V27.8C0.3 28.8 0.6 29.6 1.1 30.1L1.3 30.3L15.4 16.2V15.5V14.8L1.3 0.7L1.1 0.9Z"
          fill="#00D2FF"
        />
        <path
          d="M20.1 20.9L15.4 16.2V15.5V14.8L20.1 10.1L20.3 10.2L25.9 13.4C27.5 14.3 27.5 15.8 25.9 16.7L20.3 19.9L20.1 20.9Z"
          fill="#FFCE00"
        />
        <path
          d="M20.3 20.8L15.4 15.5L1.1 30.1C1.6 30.7 2.5 30.8 3.6 30.2L20.3 20.8Z"
          fill="#FF3A44"
        />
        <path
          d="M20.3 10.2L3.6 0.8C2.5 0.2 1.6 0.3 1.1 0.9L15.4 15.5L20.3 10.2Z"
          fill="#00E676"
        />
      </svg>

      <div className="min-w-0 leading-none">
        <span
          className={`block font-bold tracking-wider text-slate-300 uppercase ${
            isSmall ? 'text-[9px]' : 'text-[10px]'
          }`}
        >
          {eyebrow}
        </span>
        <span
          className={`mt-0.5 block font-extrabold tracking-tight text-white ${
            isSmall ? 'text-sm' : 'text-[15px]'
          }`}
        >
          Google Play
        </span>
        <span
          className={`mt-1 inline-flex items-center rounded-full bg-[#00C853]/20 px-2 py-0.5 font-extrabold text-[#6EE7B7] ${
            isSmall ? 'text-[9px]' : 'text-[10px]'
          }`}
        >
          {appLabel}
        </span>
      </div>
    </a>
  );
}
