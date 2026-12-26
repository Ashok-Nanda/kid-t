'use client';

import React, { useEffect } from 'react';
import { XIcon } from '@/components/Icons';

export function SlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  widthClass = 'max-w-xl',
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  widthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#111315]/25 backdrop-blur-[1px] transition-opacity"
      />
      <div
        className={`relative z-10 flex h-full w-full ${widthClass} flex-col border-l border-[#E8E8E4] bg-white shadow-drawer`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E8E8E4] bg-[#F7F7F5]/60 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-bold tracking-tight text-[#111315]">
                {title}
              </h2>
              {badge}
            </div>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-[#5C626B]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E8E8E4] bg-white text-[#5C626B] transition hover:bg-[#F1F1EE] hover:text-[#111315]"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[#E8E8E4] bg-[#F7F7F5]/60 px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
