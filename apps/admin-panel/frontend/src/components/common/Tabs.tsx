'use client';

import React from 'react';

export interface TabItem<T extends string = string> {
  key: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  variant = 'pill',
  className = '',
}: {
  tabs: TabItem<T>[];
  activeTab: T;
  onChange: (key: T) => void;
  variant?: 'pill' | 'underline';
  className?: string;
}) {
  if (variant === 'underline') {
    return (
      <div
        className={`flex flex-wrap items-center gap-5 border-b border-[#E8E8E4] ${className}`}
      >
        {tabs.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
                active
                  ? 'border-[#26043A] text-[#111315]'
                  : 'border-transparent text-[#5C626B] hover:text-[#111315]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active
                      ? 'bg-[#F4EEF8] text-[#26043A]'
                      : 'bg-[#F1F1EE] text-[#5C626B]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5] p-1 ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              active
                ? 'bg-white text-[#111315] shadow-card ring-1 ring-inset ring-[#E8E8E4]'
                : 'text-[#5C626B] hover:text-[#111315]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                  active
                    ? 'bg-[#F4EEF8] text-[#26043A]'
                    : 'bg-[#E8E8E4]/70 text-[#5C626B]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
