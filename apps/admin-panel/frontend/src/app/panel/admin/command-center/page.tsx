'use client';

import React, { FormEvent, useMemo, useState } from 'react';
import { canAccessPanel, type PanelKind } from '@kid-t/shared';
import {
  commandCenterApi,
  type AssistantAskResponse,
} from '@/lib/api-client';
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  BotIcon,
  CheckCircleIcon,
  RefreshIcon,
  TicketIcon,
} from '@/components/Icons';
import {
  Badge,
  FilterBar,
  MetricStrip,
  SectionCard,
  StatCard,
  StatusBadge,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';
import type { PanelNavKey } from '@/features/panel/config/navigation';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  highlights?: AssistantAskResponse['highlights'];
  recommendedActions?: AssistantAskResponse['recommendedActions'];
  timestamp: string;
}

const QUICK_PROMPTS = [
  'What happened latest and what requires my action?',
  'Check incidents and support tickets',
  'Check live rides, drivers, and GPS status',
  'Check payment, SMS, Mail, Firebase, and Maps integrations',
];

export default function CommandCenterPage() {
  const {
    accessToken,
    principal,
    activePanel,
    commandCenter,
    navigateTo,
    switchPanel,
    reloadAll: onRefreshCommandCenter,
    setError,
  } = usePanel();

  function onNavigateTarget(targetNav: string, targetPanel?: PanelKind) {
    if (
      principal &&
      targetPanel &&
      targetPanel !== activePanel &&
      canAccessPanel(principal.role, targetPanel)
    ) {
      switchPanel(targetPanel, targetNav as PanelNavKey);
    } else {
      navigateTo(targetNav as PanelNavKey);
    }
  }

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const flowChecks = commandCenter?.flowChecks ?? [];

  const filteredChecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return flowChecks.filter((item) => {
      if (severityFilter !== 'ALL' && item.severity !== severityFilter) {
        return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.summary.toLowerCase().includes(q) &&
        !item.stage.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [flowChecks, severityFilter, searchQuery]);

  async function sendQuestion(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setAsking(true);
    setError(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');

    try {
      const res = await commandCenterApi.askAssistant(
        accessToken!,
        trimmed,
        activePanel,
      );
      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: 'assistant',
        text: res.answer,
        highlights: res.highlights,
        recommendedActions: res.recommendedActions,
        timestamp: new Date(res.generatedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Assistant request failed.',
      );
    } finally {
      setAsking(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void sendQuestion(question);
  }

  if (!accessToken || !principal) return null;

  const health = commandCenter?.overallHealth ?? 'HEALTHY';
  const snap = commandCenter?.latestSnapshot;

  return (
    <div className="space-y-6">
      {/* Top Health & Action Bar */}
      <SectionCard
        className="p-4 sm:p-5"
        bodyClassName="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8E8E4] bg-[#F7F7F5] text-[#111315]">
            {health === 'HEALTHY' ? (
              <CheckCircleIcon className="h-5 w-5 text-[#16A34A]" />
            ) : (
              <AlertTriangleIcon className="h-5 w-5 text-[#D97706]" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#111315]">
                Transport Flow Diagnostics
              </h3>
              <StatusBadge value={health} />
            </div>
            <p className="mt-0.5 text-xs text-[#5C626B]">
              Pre-dashboard checks across approvals, telemetry gaps, billing, and safety incidents.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void onRefreshCommandCenter()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs font-semibold text-[#111315] transition hover:bg-[#F7F7F5]"
          >
            <RefreshIcon className="h-3.5 w-3.5 text-[#5C626B]" />
            <span>Re-scan Flow</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onNavigateTarget(
                activePanel === 'support' ? 'support-overview' : 'dashboard',
                activePanel,
              )
            }
            className="inline-flex h-9 items-center rounded-lg bg-[#26043A] px-4 text-xs font-semibold text-white transition hover:bg-[#380954]"
          >
            Continue to Dashboard →
          </button>
        </div>
      </SectionCard>

      {/* KPI Strip */}
      <MetricStrip columns={4}>
        <StatCard
          label="Admin Actions Required"
          value={commandCenter?.actionRequiredCount ?? 0}
          hint={`${commandCenter?.criticalCount ?? 0} critical · ${commandCenter?.warningCount ?? 0} warnings`}
          tone={(commandCenter?.criticalCount ?? 0) > 0 ? 'rose' : 'plum'}
          icon={<AlertTriangleIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Active Rides Now"
          value={snap?.activeRidesCount ?? 0}
          hint={`${snap?.totalDrivers ?? 0} drivers · ${snap?.totalVehicles ?? 0} autos`}
          tone="emerald"
          delta="Live"
          icon={<AutoRickshawIcon className="h-4 w-4" />}
          onClick={() => onNavigateTarget('tracking', 'admin')}
        />
        <StatCard
          label="Open Incidents"
          value={snap?.openIncidentsCount ?? 0}
          hint="Safety & GPS alerts"
          tone={(snap?.openIncidentsCount ?? 0) > 0 ? 'rose' : 'default'}
          icon={<AlertTriangleIcon className="h-4 w-4" />}
          onClick={() =>
            onNavigateTarget(
              activePanel === 'support' ? 'support-incidents' : 'tracking',
              activePanel,
            )
          }
        />
        <StatCard
          label="Open Support Tickets"
          value={snap?.openTicketsCount ?? 0}
          hint="Parent & driver helpdesk"
          tone={(snap?.openTicketsCount ?? 0) > 0 ? 'amber' : 'default'}
          icon={<TicketIcon className="h-4 w-4" />}
          onClick={() => onNavigateTarget('support-tickets', 'support')}
        />
      </MetricStrip>

      {/* Main Split: Flow Diagnostics (7) + Assistant Bot (5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionCard
            title="Flow Issues & Actions"
            badge={<Badge tone="neutral">{filteredChecks.length}</Badge>}
            subtitle={
              commandCenter?.generatedAt
                ? `Last scanned ${new Date(commandCenter.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : 'Scanning flow state...'
            }
            dividedHeader
          >
            <FilterBar
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Filter diagnostics by stage or issue..."
              activeQuickFilter={severityFilter}
              onQuickFilterChange={setSeverityFilter}
              quickFilters={[
                { key: 'ALL', label: 'All Checks', count: flowChecks.length },
                {
                  key: 'CRITICAL',
                  label: 'Critical',
                  count: flowChecks.filter((i) => i.severity === 'CRITICAL').length,
                },
                {
                  key: 'ACTION_REQUIRED',
                  label: 'Action Required',
                  count: flowChecks.filter((i) => i.severity === 'ACTION_REQUIRED').length,
                },
                {
                  key: 'HEALTHY',
                  label: 'Healthy',
                  count: flowChecks.filter((i) => i.severity === 'HEALTHY').length,
                },
              ]}
            />

            {!commandCenter ? (
              <p className="py-10 text-center text-xs text-[#8C939D]">
                Scanning database flow state...
              </p>
            ) : filteredChecks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#E8E8E4] bg-[#F7F7F5]/60 py-10 text-center text-xs text-[#8C939D]">
                No flow checks match the current filter.
              </p>
            ) : (
              <div className="divide-y divide-[#E8E8E4] overflow-hidden rounded-xl border border-[#E8E8E4]">
                {filteredChecks.map((item) => {
                  const stripeCls =
                    item.severity === 'CRITICAL'
                      ? 'border-l-[#DC2626]'
                      : item.severity === 'ACTION_REQUIRED'
                        ? 'border-l-[#D97706]'
                        : item.severity === 'WARNING'
                          ? 'border-l-sky-500'
                          : 'border-l-[#16A34A]';

                  return (
                    <div
                      key={item.id}
                      className={`border-l-[3px] bg-white p-4 transition hover:bg-[#F7F7F5]/70 ${stripeCls}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">{item.stage}</Badge>
                            <StatusBadge value={item.severity} />
                          </div>
                          <p className="mt-1.5 text-sm font-semibold text-[#111315]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5C626B]">
                            {item.summary}
                          </p>
                          {item.details.length > 0 && (
                            <ul className="mt-2 space-y-1 text-[11px] text-[#5C626B]">
                              {item.details.map((d, i) => (
                                <li key={i} className="truncate font-mono">
                                  • {d}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigateTarget(item.targetNav, item.panel)}
                          className="shrink-0 rounded-lg border border-[#E8E8E4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#111315] transition hover:border-[#26043A]/30 hover:bg-[#F4EEF8] hover:text-[#26043A]"
                        >
                          {item.actionLabel} →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Personal Operations Assistant Bot */}
        <div className="lg:col-span-5">
          <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E8E8E4] bg-white">
            <div className="flex items-center justify-between border-b border-[#E8E8E4] bg-[#F7F7F5] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#26043A]/15 bg-[#F4EEF8] text-[#26043A]">
                  <BotIcon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#111315]">
                    Kid T Personal Assistant
                  </h3>
                  <p className="text-[11px] text-[#5C626B]">
                    Live PostgreSQL briefing &amp; ops advisor
                  </p>
                </div>
              </div>
              <Badge tone="success" dot pulse>
                Live DB
              </Badge>
            </div>

            {/* Quick Prompt Chips */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#E8E8E4] bg-white px-4 py-3">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  disabled={asking}
                  onClick={() => void sendQuestion(qp)}
                  className="rounded-full border border-[#E8E8E4] bg-[#F7F7F5] px-2.5 py-1 text-[11px] font-medium text-[#111315] transition hover:border-[#26043A]/30 hover:bg-[#F4EEF8] hover:text-[#26043A] disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Conversation Thread */}
            <div
              className="flex-1 space-y-3 overflow-y-auto p-4"
              style={{ maxHeight: 420, minHeight: 280 }}
            >
              {messages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E8E8E4] bg-[#F7F7F5]/60 p-4 text-xs text-[#5C626B]">
                  <p className="font-semibold text-[#111315]">
                    Ask anything about Kid T live operations
                  </p>
                  <p className="mt-1 text-[11px]">
                    Click a briefing prompt above or ask below. Answers read live journeys, incidents, tickets, approvals, audit logs, and developer integrations from PostgreSQL.
                  </p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3.5 text-xs ${m.sender === 'user'
                        ? 'ml-6 border-[#26043A]/15 bg-[#F4EEF8]/50'
                        : 'mr-4 border-[#E8E8E4] bg-[#F7F7F5]/70'
                      }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-[#8C939D] tabular-nums">
                      <span>{m.sender === 'user' ? 'You' : 'Kid T Assistant'}</span>
                      <span>{m.timestamp}</span>
                    </div>
                    <p className="whitespace-pre-line leading-relaxed text-[#111315]">
                      {m.text}
                    </p>

                    {m.highlights && m.highlights.length > 0 && (
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                        {m.highlights.map((h) => (
                          <div
                            key={h.label}
                            className="rounded-lg border border-[#E8E8E4] bg-white px-2.5 py-1.5"
                          >
                            <p className="text-[10px] text-[#8C939D]">{h.label}</p>
                            <p className="text-[11px] font-semibold text-[#111315] tabular-nums">
                              {h.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.recommendedActions && m.recommendedActions.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {m.recommendedActions.map((act, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onNavigateTarget(act.targetNav, act.panel)}
                            className="rounded-lg border border-[#26043A]/20 bg-white px-2.5 py-1 text-[10px] font-semibold text-[#26043A] transition hover:bg-[#F4EEF8]"
                          >
                            {act.label} →
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="flex gap-2 border-t border-[#E8E8E4] bg-[#F7F7F5]/60 p-3.5"
            >
              <input
                type="text"
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about updates, blockers, GPS, or tickets..."
                className="h-9 flex-1 rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] placeholder:text-[#8C939D] focus:border-[#26043A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                className="h-9 rounded-lg bg-[#26043A] px-4 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:opacity-50"
              >
                {asking ? 'Thinking...' : 'Ask'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
