'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { canAccessPanel } from '@kid-t/shared';
import {
  AutoRickshawIcon,
  ChevronRightIcon,
  ChildrenIcon,
  DriversIcon,
  SearchIcon,
  TicketIcon,
  XIcon,
} from '@/components/Icons';
import { usePanel } from '@/features/panel/context/PanelContext';
import type { PanelNavKey } from '@/features/panel/config/navigation';

interface CommandEntry {
  id: string;
  title: string;
  meta: string;
  group: string;
  Icon?: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    principal,
    activePanel,
    sidebarItems,
    navigateTo,
    switchPanel,
    reloadAll,
    childrenList,
    drivers,
    autos,
    supportTickets,
    selectTicket,
  } = usePanel();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const entries = useMemo<CommandEntry[]>(() => {
    const list: CommandEntry[] = [];

    for (const item of sidebarItems) {
      list.push({
        id: `nav-${item.key}`,
        title: item.label,
        meta: item.group ?? 'Navigation',
        group: 'Modules',
        Icon: item.Icon,
        onSelect: () => {
          navigateTo(item.key);
          onClose();
        },
      });
    }

    list.push({
      id: 'nav-profile',
      title: 'Profile & 2FA Settings',
      meta: 'Personal credentials and authenticator setup',
      group: 'Quick Actions',
      onSelect: () => {
        navigateTo('profile');
        onClose();
      },
    });

    if (principal && canAccessPanel(principal.role, activePanel === 'admin' ? 'support' : 'admin')) {
      const targetPanel = activePanel === 'admin' ? 'support' : 'admin';
      list.push({
        id: `switch-${targetPanel}`,
        title: `Switch to ${targetPanel === 'support' ? 'Support Desk' : 'Admin Panel'}`,
        meta: `Change workspace mode (${principal.role})`,
        group: 'Quick Actions',
        onSelect: () => {
          switchPanel(targetPanel);
          onClose();
        },
      });
    }

    list.push({
      id: 'action-refresh',
      title: 'Sync Live Database Snapshot',
      meta: 'Reload children, fleet, rides, incidents, and tickets',
      group: 'Quick Actions',
      onSelect: () => {
        void reloadAll();
        onClose();
      },
    });

    const trimmed = query.trim().toLowerCase();
    if (trimmed.length >= 2) {
      childrenList.slice(0, 40).forEach((c) => {
        list.push({
          id: `child-${c.id}`,
          title: c.fullName,
          meta: `Child · ${c.displayCode}${c.gradeOrGroup ? ` · ${c.gradeOrGroup}` : ''}`,
          group: 'Children',
          Icon: ChildrenIcon,
          onSelect: () => {
            navigateTo(activePanel === 'support' ? 'support-lookup' : 'parents');
            onClose();
          },
        });
      });

      drivers.slice(0, 40).forEach((d) => {
        list.push({
          id: `driver-${d.id}`,
          title: d.user.displayName,
          meta: `Driver · ${d.verificationStatus} · ${d.isActive ? 'Active' : 'Inactive'}`,
          group: 'Drivers & Autos',
          Icon: DriversIcon,
          onSelect: () => {
            navigateTo('drivers');
            onClose();
          },
        });
      });

      autos.slice(0, 40).forEach((a) => {
        list.push({
          id: `auto-${a.id}`,
          title: a.registrationNumber,
          meta: `Auto · ${a.status} · ${a.capacity} seats`,
          group: 'Drivers & Autos',
          Icon: AutoRickshawIcon,
          onSelect: () => {
            navigateTo('drivers');
            onClose();
          },
        });
      });

      supportTickets.slice(0, 30).forEach((t) => {
        list.push({
          id: `ticket-${t.id}`,
          title: t.subject,
          meta: `Ticket · ${t.status} · ${t.createdBy.displayName}`,
          group: 'Tickets',
          Icon: TicketIcon,
          onSelect: () => {
            void selectTicket(t.id);
            navigateTo(
              (activePanel === 'support'
                ? 'support-tickets'
                : 'command-center') as PanelNavKey,
            );
            onClose();
          },
        });
      });
    }

    if (!trimmed) {
      return list.slice(0, 12);
    }

    return list
      .filter(
        (entry) =>
          entry.title.toLowerCase().includes(trimmed) ||
          entry.meta.toLowerCase().includes(trimmed) ||
          entry.group.toLowerCase().includes(trimmed),
      )
      .slice(0, 14);
  }, [
    sidebarItems,
    principal,
    activePanel,
    query,
    childrenList,
    drivers,
    autos,
    supportTickets,
    navigateTo,
    switchPanel,
    reloadAll,
    selectTicket,
    onClose,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(Math.max(entries.length - 1, 0), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && entries[selectedIndex]) {
        e.preventDefault();
        entries[selectedIndex].onSelect();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, entries, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#111315]/30 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[#E8E8E4] bg-white shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E8E8E4] px-4 py-3">
          <SearchIcon className="h-4 w-4 shrink-0 text-[#8C939D]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, child, driver, auto, or ticket..."
            className="w-full bg-transparent text-sm text-[#111315] placeholder:text-[#8C939D] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-md p-1 text-[#8C939D] hover:bg-[#F7F7F5] hover:text-[#111315]"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden rounded border border-[#E8E8E4] bg-[#F7F7F5] px-1.5 py-0.5 text-[10px] font-medium text-[#8C939D] sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {entries.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#8C939D]">
              No modules or live records match “{query}”.
            </p>
          ) : (
            <div className="space-y-0.5">
              {entries.map((item, idx) => {
                const Icon = item.Icon;
                const active = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.onSelect}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active ? 'bg-[#F7F7F5]' : 'hover:bg-[#F7F7F5]/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                          active
                            ? 'border-[#26043A]/20 bg-[#F4EEF8] text-[#26043A]'
                            : 'border-[#E8E8E4] bg-white text-[#5C626B]'
                        }`}
                      >
                        {Icon ? (
                          <Icon className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRightIcon className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#111315]">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-[#5C626B]">
                          {item.meta}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-[#E8E8E4] bg-white px-2 py-0.5 text-[10px] font-medium text-[#8C939D]">
                      {item.group}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E8E8E4] bg-[#F7F7F5] px-4 py-2 text-[10px] font-medium text-[#8C939D]">
          <span>↑↓ Navigate · ↵ Open</span>
          <span>Live DB Index</span>
        </div>
      </div>
    </div>
  );
}
