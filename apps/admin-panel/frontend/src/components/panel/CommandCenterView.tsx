'use client';

import React, { FormEvent, useState } from 'react';
import { type PanelKind } from '@kid-t/shared';
import {
  commandCenterApi,
  type AssistantAskResponse,
  type CommandCenterResponse,
} from '@/lib/api-client';
import {
  AlertTriangleIcon,
  BotIcon,
  CheckCircleIcon,
  RefreshIcon,
} from '@/components/Icons';
import { StatusBadge } from '@/components/TablePrimitives';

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

export function CommandCenterView({
  accessToken,
  activePanel,
  commandCenter,
  onNavigateTarget,
  onRefreshCommandCenter,
  setError,
}: {
  accessToken: string;
  activePanel: PanelKind;
  commandCenter: CommandCenterResponse | null;
  onNavigateTarget: (targetNav: string, targetPanel?: PanelKind) => void;
  onRefreshCommandCenter: () => Promise<void>;
  setError: (msg: string | null) => void;
}) {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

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
        accessToken,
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

  const health = commandCenter?.overallHealth ?? 'HEALTHY';
  const healthBadge =
    health === 'CRITICAL'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : health === 'ATTENTION_REQUIRED'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700';

  const snap = commandCenter?.latestSnapshot;

  return (
    <div className="space-y-6">
      {/* Top Health & Action Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${healthBadge}`}
          >
            {health === 'HEALTHY' ? (
              <CheckCircleIcon className="h-6 w-6" />
            ) : (
              <AlertTriangleIcon className="h-6 w-6" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#26043A]">
                Transport Flow Diagnostics &amp; Action Center
              </h2>
              <StatusBadge value={health} />
            </div>
            <p className="text-xs text-slate-500">
              Live pre-dashboard check for flow blockers, pending approvals, telemetry gaps, and incidents.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void onRefreshCommandCenter()}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshIcon className="h-3.5 w-3.5" />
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
            className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
          >
            Continue to Dashboard →
          </button>
        </div>
      </div>

      {/* Live Snapshot Counters */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-slate-400">
            Admin Actions Required
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#26043A]">
            {commandCenter?.actionRequiredCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-500">
            {commandCenter?.criticalCount ?? 0} critical ·{' '}
            {commandCenter?.warningCount ?? 0} warnings
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-slate-400">
            Active Rides Now
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#059669]">
            {snap?.activeRidesCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-500">
            {snap?.totalDrivers ?? 0} drivers · {snap?.totalVehicles ?? 0} autos
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-slate-400">
            Open Incidents
          </p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">
            {snap?.openIncidentsCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-500">Safety &amp; GPS alerts</p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-slate-400">
            Open Support Tickets
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {snap?.openTicketsCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-500">Parent &amp; driver helpdesk</p>
        </div>
      </div>

      {/* Main Split: Flow Issues / Action Required (Left 7) + Personal Assistant Bot (Right 5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#26043A]">
                Flow Issues &amp; Actions Required ({commandCenter?.flowChecks.length ?? 0})
              </h3>
              <span className="text-[11px] text-slate-400">
                Updated{' '}
                {commandCenter?.generatedAt
                  ? new Date(commandCenter.generatedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'now'}
              </span>
            </div>

            {!commandCenter ? (
              <p className="py-10 text-center text-xs text-slate-400">
                Scanning database flow state...
              </p>
            ) : (
              <div className="space-y-3">
                {commandCenter.flowChecks.map((item) => {
                  const cardTone =
                    item.severity === 'CRITICAL'
                      ? 'border-rose-200 bg-rose-50/40'
                      : item.severity === 'ACTION_REQUIRED'
                        ? 'border-amber-200 bg-amber-50/40'
                        : item.severity === 'WARNING'
                          ? 'border-sky-200 bg-sky-50/40'
                          : 'border-emerald-200 bg-emerald-50/40';
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 transition ${cardTone}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                              {item.stage}
                            </span>
                            <StatusBadge value={item.severity} />
                          </div>
                          <p className="mt-1.5 text-sm font-bold text-slate-900">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {item.summary}
                          </p>
                          {item.details.length > 0 && (
                            <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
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
                          className="shrink-0 rounded-full bg-[#26043A] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#380954]"
                        >
                          {item.actionLabel} →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Personal Operations Assistant Bot */}
        <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white shadow-card lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 bg-[#26043A] px-5 py-4 text-white rounded-t-2xl">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00C853] text-white">
                <BotIcon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">Kid T Personal Assistant</h3>
                <p className="text-[11px] text-purple-200">
                  Live database briefing &amp; flow advisor
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#E6FBF0]">
              Live DB
            </span>
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50/70 p-3">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={asking}
                onClick={() => void sendQuestion(qp)}
                className="rounded-full border border-[#26043A]/20 bg-white px-2.5 py-1 text-[11px] font-medium text-[#26043A] transition hover:bg-[#F3E8FF] disabled:opacity-50"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Conversation Thread */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4" style={{ maxHeight: 420, minHeight: 280 }}>
            {messages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-xs text-slate-600">
                <p className="font-bold text-[#26043A]">
                  Ask me anything about your latest Kid T operations:
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Click a quick briefing prompt above or ask a question below. I inspect live journeys, incidents, support tickets, driver/auto approvals, audit events, and developer integrations directly from PostgreSQL.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    m.sender === 'user'
                      ? 'ml-6 border-[#26043A]/20 bg-[#F3E8FF]/60'
                      : 'mr-4 border-slate-200 bg-slate-50/80'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-slate-400">
                    <span>
                      {m.sender === 'user' ? 'You' : 'Kid T Assistant'}
                    </span>
                    <span>{m.timestamp}</span>
                  </div>
                  <p className="whitespace-pre-line leading-relaxed text-slate-800">
                    {m.text}
                  </p>

                  {m.highlights && m.highlights.length > 0 && (
                    <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                      {m.highlights.map((h) => (
                        <div
                          key={h.label}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                        >
                          <p className="text-[10px] text-slate-400">{h.label}</p>
                          <p className="text-[11px] font-bold text-slate-800">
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
                          className="rounded-full bg-[#059669] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#047857]"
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
            className="flex gap-2 border-t border-slate-100 p-3.5"
          >
            <input
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about latest updates, blockers, GPS, or tickets..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#380954] disabled:opacity-50"
            >
              {asking ? 'Thinking...' : 'Ask'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
