'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { canAccessPanel, type PanelKind } from '@kid-t/shared';
import {
  AlertTriangleIcon,
  BellIcon,
  CommandIcon,
  LogOutIcon,
  PanelLeftIcon,
  RefreshIcon,
  SearchIcon,
  UserIcon,
  XIcon,
} from '@/components/Icons';
import {
  AvatarBadge,
  Badge,
  Breadcrumbs,
  PageHeader,
  type BreadcrumbItem,
} from '@/components/common';
import type { NavModuleItem } from '../config/navigation';
import { usePanel } from '../context/PanelContext';
import { AuthScreen } from './AuthScreen';
import { CommandPalette } from './CommandPalette';

export function PanelShell({ children }: { children: React.ReactNode }) {
  const {
    accessToken,
    principal,
    userProfile,
    displayStaffName,
    organization,
    activePanel,
    activeNav,
    sidebarItems,
    activeNavMeta,
    navigateTo,
    switchPanel,
    signOut,
    incidents,
    supportTickets,
    openAlerts,
    openTickets,
    loading,
    setLoading,
    banner,
    setBanner,
    error,
    setError,
    reloadAll,
  } = usePanel();

  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const showWebNotification = useCallback(
    async (title: string, body: string) => {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        return;
      }
      try {
        let permission = window.Notification.permission;
        if (permission === 'default') {
          permission = await window.Notification.requestPermission();
        }
        if (permission === 'granted') {
          new window.Notification(title, {
            body,
            icon: '/kid-t-icon.png',
          });
        }
      } catch {
        // Ignore browser notification restrictions
      }
    },
    [],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setHeaderMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 4000);
    return () => window.clearTimeout(timer);
  }, [banner, setBanner]);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(null), 6000);
    return () => window.clearTimeout(timer);
  }, [error, setError]);

  const groupedNav = useMemo(() => {
    const groups: Array<{ label: string; items: NavModuleItem[] }> = [];
    const indexByGroup = new Map<string, number>();
    for (const item of sidebarItems) {
      const g = item.group ?? 'Workspace';
      const existingIdx = indexByGroup.get(g);
      if (existingIdx === undefined) {
        indexByGroup.set(g, groups.length);
        groups.push({ label: g, items: [item] });
      } else {
        groups[existingIdx].items.push(item);
      }
    }
    return groups;
  }, [sidebarItems]);

  if (!principal || !accessToken) {
    return <AuthScreen />;
  }

  const canSwitchToAdmin = canAccessPanel(principal.role, 'admin');
  const canSwitchToSupport = canAccessPanel(principal.role, 'support');

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const activeToast = error
    ? { kind: 'error' as const, message: error }
    : banner
      ? { kind: 'success' as const, message: banner }
      : null;

  const pageTitle =
    activeNav === 'profile'
      ? 'Profile, 2FA & Sessions'
      : (activeNavMeta?.label ?? 'Panel');
  const pageSubtitle =
    activeNav === 'profile'
      ? 'Personal credentials, Two-Factor Authentication, and active device sessions.'
      : activeNavMeta?.subtitle;

  const breadcrumbItems: BreadcrumbItem[] = [
    {
      label: activePanel === 'support' ? 'Support Desk' : 'Admin Panel',
      onClick: () =>
        navigateTo(
          activePanel === 'support' ? 'support-overview' : 'command-center',
        ),
    },
    ...(activeNavMeta?.group
      ? [{ label: activeNavMeta.group }]
      : activeNav === 'profile'
        ? [{ label: 'Account' }]
        : []),
    { label: pageTitle },
  ];

  const openIncidentsList = incidents.filter((i) => i.status !== 'RESOLVED').slice(0, 3);
  const urgentTicketsList = supportTickets
    .filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED')
    .slice(0, 3);

  function renderSidebarContent(mobile = false) {
    const collapsed = !mobile && sidebarCollapsed;
    return (
      <>
        <div
          className={`flex h-14 shrink-0 items-center border-b border-[#E8E8E4] ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link
            href={
              activePanel === 'support'
                ? '/panel/support/command-center'
                : '/panel/admin/command-center'
            }
            onClick={() => mobile && setMobileNavOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
          >
            <img
              src="/kid-t-icon.png"
              alt="Kid T icon"
              className="h-8 w-8 shrink-0 rounded-lg border border-[#E8E8E4] bg-white object-contain p-1"
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-bold tracking-tight text-[#111315]">
                    Kid T
                  </span>
                  <span className="rounded-md bg-[#F4EEF8] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#26043A]">
                    {activePanel === 'support' ? 'Support' : 'Admin'}
                  </span>
                </div>
                <p className="truncate text-[10px] font-medium text-[#8C939D]">
                  {organization?.name ??
                    userProfile?.organization?.name ??
                    'Operations Suite'}
                </p>
              </div>
            )}
          </Link>

          {mobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-[#5C626B] hover:bg-[#ECECE8]"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
          {groupedNav.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#8C939D]">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map(({ key, href, label, Icon, badge }) => {
                  const active = activeNav === key;
                  return (
                    <Link
                      key={key}
                      href={href}
                      title={collapsed ? label : undefined}
                      onClick={() => mobile && setMobileNavOpen(false)}
                      className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] transition ${
                        collapsed ? 'justify-center' : ''
                      } ${
                        active
                          ? 'bg-white font-semibold text-[#111315] shadow-card ring-1 ring-inset ring-[#E8E8E4]'
                          : 'font-medium text-[#5C626B] hover:bg-[#ECECE8]/70 hover:text-[#111315]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition ${
                          active
                            ? 'text-[#26043A]'
                            : 'text-[#8C939D] group-hover:text-[#111315]'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{label}</span>}
                      {!collapsed && badge !== undefined && badge > 0 && (
                        <span className="ml-auto rounded-full bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                          {badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-[#E8E8E4] p-2.5">
          {collapsed ? (
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign out"
              className="flex w-full items-center justify-center rounded-xl p-2 text-[#5C626B] transition hover:bg-[#ECECE8] hover:text-[#DC2626]"
            >
              <LogOutIcon className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E8E8E4] bg-white px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <AvatarBadge name={displayStaffName} size="xs" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#111315]">
                    {displayStaffName}
                  </p>
                  <p className="truncate text-[10px] font-medium text-[#8C939D]">
                    {principal?.role.replace(/_/g, ' ') ?? ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                title="Sign out"
                className="shrink-0 rounded-lg p-1.5 text-[#8C939D] transition hover:bg-[#F7F7F5] hover:text-[#DC2626]"
              >
                <LogOutIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F7F5] text-[#111315]">
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
      />

      {/* Floating Top-Middle Toast */}
      {activeToast && (
        <div className="fixed left-1/2 top-4 z-50 w-full max-w-md -translate-x-1/2 px-4">
          <div
            role="status"
            onClick={() =>
              void showWebNotification(
                activeToast.kind === 'error'
                  ? 'Kid T Panel Alert'
                  : 'Kid T Panel Update',
                activeToast.message,
              )
            }
            title="Click to show browser notification"
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg backdrop-blur-md transition ${
              activeToast.kind === 'error'
                ? 'border-rose-200 bg-rose-50/95 text-[#B91C1C]'
                : 'border-emerald-200 bg-emerald-50/95 text-[#15803D]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  activeToast.kind === 'error' ? 'bg-[#DC2626]' : 'bg-[#16A34A]'
                }`}
              />
              <span className="truncate">{activeToast.message}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (activeToast.kind === 'error') {
                  setError(null);
                } else {
                  setBanner(null);
                }
              }}
              className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold opacity-70 hover:bg-black/5 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-[#111315]/25"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-[#E8E8E4] bg-[#F7F7F5]">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop Slim 240px Neutral Sidebar (Collapsible to 68px rail) */}
      <aside
        className={`hidden h-screen shrink-0 flex-col border-r border-[#E8E8E4] bg-[#F7F7F5] transition-[width] duration-200 lg:flex ${
          sidebarCollapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Main Workspace */}
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-white">
        {/* Top Navbar */}
        <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E8E8E4] bg-white px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E8E4] bg-[#F7F7F5] text-[#5C626B] hover:text-[#111315] lg:hidden"
            >
              <PanelLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E8E8E4] bg-white text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315] lg:inline-flex"
            >
              <PanelLeftIcon className="h-4 w-4" />
            </button>

            <Breadcrumbs items={breadcrumbItems} className="hidden sm:flex" />
          </div>

          <div className="flex items-center gap-2">
            {/* Cmd+K Quick Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#E8E8E4] bg-[#F7F7F5] px-2.5 text-xs text-[#5C626B] transition hover:border-[#D4D4CE] hover:text-[#111315]"
            >
              <SearchIcon className="h-3.5 w-3.5 text-[#8C939D]" />
              <span className="hidden md:inline">Quick jump...</span>
              <kbd className="hidden items-center gap-0.5 rounded border border-[#E8E8E4] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#8C939D] sm:inline-flex">
                <CommandIcon className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            {/* Panel Switcher Dropdown */}
            <div className="flex items-center">
              <label htmlFor="header-panel-switch" className="sr-only">
                Switch panel mode
              </label>
              <select
                id="header-panel-switch"
                aria-label="Switch panel mode"
                value={activePanel}
                onChange={(e) => switchPanel(e.target.value as PanelKind)}
                className="h-8 cursor-pointer rounded-lg border border-[#E8E8E4] bg-white px-2.5 text-xs font-semibold text-[#111315] transition hover:bg-[#F7F7F5] focus:border-[#26043A] focus:outline-none"
              >
                {canSwitchToAdmin && (
                  <option value="admin">Admin ({principal.role})</option>
                )}
                {canSwitchToSupport && (
                  <option value="support">Support ({principal.role})</option>
                )}
              </select>
            </div>

            {/* Refresh Live Snapshot */}
            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                try {
                  await reloadAll();
                  setBanner('Synced latest operational snapshot.');
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              title="Refresh live data"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E8E8E4] bg-white px-2.5 text-xs font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315] disabled:opacity-50"
            >
              <RefreshIcon
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden xl:inline">Sync</span>
            </button>

            {/* Live Alerts & Tickets Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Open safety alerts and live notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E8E4] bg-white text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315]"
              >
                <BellIcon className="h-4 w-4" />
                {openAlerts + openTickets > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[9px] font-bold text-white tabular-nums">
                    {openAlerts + openTickets}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E8E8E4] bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#E8E8E4] bg-[#F7F7F5] px-4 py-2.5">
                    <span className="text-xs font-semibold text-[#111315]">
                      Live Attention Queue
                    </span>
                    <Badge tone={openAlerts > 0 ? 'danger' : 'success'} dot>
                      {openAlerts} alerts · {openTickets} tickets
                    </Badge>
                  </div>
                  <div className="max-h-72 divide-y divide-[#E8E8E4] overflow-y-auto">
                    {openIncidentsList.length === 0 &&
                    urgentTicketsList.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-[#8C939D]">
                        All clear — no unresolved alerts or tickets.
                      </p>
                    ) : (
                      <>
                        {openIncidentsList.map((inc) => (
                          <button
                            key={inc.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigateTo(
                                activePanel === 'support'
                                  ? 'support-incidents'
                                  : 'tracking',
                              );
                            }}
                            className="flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition hover:bg-[#F7F7F5]"
                          >
                            <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[#111315]">
                                {inc.category.replace(/_/g, ' ')}
                              </p>
                              <p className="truncate text-[11px] text-[#5C626B]">
                                {inc.summary}
                              </p>
                            </div>
                          </button>
                        ))}
                        {urgentTicketsList.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigateTo(
                                activePanel === 'support'
                                  ? 'support-tickets'
                                  : 'command-center',
                              );
                            }}
                            className="flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition hover:bg-[#F7F7F5]"
                          >
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#D97706]" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[#111315]">
                                {t.subject}
                              </p>
                              <p className="truncate text-[11px] text-[#5C626B]">
                                {t.createdBy.displayName} · {t.priority}
                              </p>
                            </div>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E8E8E4] bg-[#F7F7F5] px-4 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        const alertMsg =
                          openAlerts > 0
                            ? `${openAlerts} unresolved safety alert(s), ${openTickets} open ticket(s).`
                            : 'All clear — zero unresolved safety alerts.';
                        void showWebNotification('Kid T Alerts', alertMsg);
                        setNotifOpen(false);
                      }}
                      className="text-[11px] font-semibold text-[#5C626B] hover:text-[#111315]"
                    >
                      Test browser alert
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigateTo(
                          activePanel === 'support'
                            ? 'support-incidents'
                            : 'tracking',
                        );
                      }}
                      className="text-[11px] font-semibold text-[#26043A] hover:underline"
                    >
                      Open queue →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Staff Profile Menu */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setHeaderMenuOpen((v) => !v)}
                className="flex h-8 items-center gap-2 rounded-lg border border-[#E8E8E4] bg-white px-2 text-xs font-medium text-[#111315] transition hover:bg-[#F7F7F5]"
              >
                <AvatarBadge name={displayStaffName} size="xs" />
                <span className="hidden max-w-[100px] truncate sm:inline">
                  {displayStaffName}
                </span>
                <span className="text-[10px] text-[#8C939D]">▾</span>
              </button>

              {headerMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#E8E8E4] bg-white p-1.5 shadow-xl">
                  <div className="border-b border-[#E8E8E4] px-3 py-2.5">
                    <p className="truncate text-xs font-semibold text-[#111315]">
                      {displayStaffName}
                    </p>
                    <p className="truncate text-[11px] text-[#5C626B]">
                      {userProfile?.email ?? principal.role}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge
                        tone={userProfile?.twoFactorEnabled ? 'success' : 'warning'}
                        dot
                      >
                        2FA {userProfile?.twoFactorEnabled ? 'Enabled' : 'Off'}
                      </Badge>
                      <Badge tone="neutral">{principal.role.replace(/_/g, ' ')}</Badge>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        navigateTo('profile');
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#111315] hover:bg-[#F7F7F5]"
                    >
                      <UserIcon className="h-3.5 w-3.5 text-[#5C626B]" />
                      <span>Profile, 2FA &amp; Sessions</span>
                    </button>

                    {canSwitchToAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          switchPanel('admin');
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-[#111315] hover:bg-[#F7F7F5]"
                      >
                        <span>Switch to Admin Panel</span>
                        {activePanel === 'admin' && (
                          <Badge tone="brand" dot>
                            Active
                          </Badge>
                        )}
                      </button>
                    )}

                    {canSwitchToSupport && (
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          switchPanel('support');
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-[#111315] hover:bg-[#F7F7F5]"
                      >
                        <span>Switch to Support Desk</span>
                        {activePanel === 'support' && (
                          <Badge tone="success" dot>
                            Active
                          </Badge>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="border-t border-[#E8E8E4] pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        void signOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#DC2626] hover:bg-rose-50"
                    >
                      <LogOutIcon className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Page Surface */}
        <main className="flex-1 overflow-y-auto bg-[#F7F7F5]/45 px-5 py-5 lg:px-7">
          <div className="mx-auto max-w-[1440px] space-y-6">
            <PageHeader
              title={pageTitle}
              subtitle={pageSubtitle}
              badges={
                <Badge tone={activePanel === 'support' ? 'success' : 'brand'} dot>
                  {activePanel === 'support' ? 'Support Desk' : 'Admin Mode'}
                </Badge>
              }
              meta={
                <>
                  <span>{todayFormatted}</span>
                  <span>·</span>
                  <span>{organization?.name ?? 'Kid T Network'}</span>
                  {openAlerts > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-[#DC2626]">
                        {openAlerts} open alert{openAlerts > 1 ? 's' : ''}
                      </span>
                    </>
                  )}
                </>
              }
            />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
