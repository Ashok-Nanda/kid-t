'use client';

import React, { FormEvent, useState } from 'react';
import {
  hasPermission,
  Permission,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from '@kid-t/shared';
import { supportApi } from '@/lib/api-client';
import { PlusIcon, SupportIcon } from '@/components/Icons';
import {
  ExportButton,
  exportRowsToCsv,
  FilterBar,
  RequiredStar,
  SectionCard,
  StatusBadge,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function SupportTicketsPage() {
  const {
    accessToken,
    principal,
    supportTickets: tickets,
    selectedTicket,
    selectTicket,
    members,
    reloadAll,
    setBanner,
    setError,
  } = usePanel();

  const [ticketStatusFilter, setTicketStatusFilter] = useState('ALL');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('ALL');
  const [ticketSearch, setTicketSearch] = useState('');
  const [assignedToMeOnly, setAssignedToMeOnly] = useState(false);

  const [showNewTicket, setShowNewTicket] = useState(false);
  const [newCategory, setNewCategory] = useState<SupportTicketCategory>(
    SupportTicketCategory.RIDE_DELAY,
  );
  const [newPriority, setNewPriority] = useState<SupportTicketPriority>(
    SupportTicketPriority.NORMAL,
  );
  const [newSubject, setNewSubject] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newOnBehalfUserId, setNewOnBehalfUserId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!principal || !accessToken) return null;

  const canManageSupport = hasPermission(principal.role, Permission.SUPPORT_MANAGE);
  const staffMembers = members.filter((m) =>
    [
      'ORG_ADMIN',
      'PLATFORM_ADMIN',
      'SUPPORT_AGENT',
      'SAFETY_REVIEWER',
      'TRANSPORT_COORDINATOR',
    ].includes(m.role),
  );
  const externalMembers = members.filter((m) =>
    ['GUARDIAN', 'DRIVER'].includes(m.role),
  );

  const filteredTickets = tickets.filter((t) => {
    if (ticketStatusFilter !== 'ALL' && t.status !== ticketStatusFilter) return false;
    if (ticketPriorityFilter !== 'ALL' && t.priority !== ticketPriorityFilter)
      return false;
    if (assignedToMeOnly && t.assignedTo?.id !== principal.userId) return false;
    if (ticketSearch.trim()) {
      const q = ticketSearch.trim().toLowerCase();
      return (
        t.subject.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.createdBy.displayName.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleCreateTicket(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await supportApi.createTicket(accessToken, {
        category: newCategory,
        priority: newPriority,
        subject: newSubject.trim(),
        description: newDescription.trim(),
        ...(newOnBehalfUserId ? { onBehalfOfUserId: newOnBehalfUserId } : {}),
      });
      setNewSubject('');
      setNewDescription('');
      setNewOnBehalfUserId('');
      setShowNewTicket(false);
      setBanner('Support ticket created and encrypted.');
      await reloadAll();
      await selectTicket(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !selectedTicket || !replyText.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await supportApi.replyToTicket(
        accessToken,
        selectedTicket.id,
        replyText.trim(),
      );
      setReplyText('');
      await reloadAll();
      await selectTicket(selectedTicket.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateTicketMeta(
    ticketId: string,
    payload: {
      status?: SupportTicketStatus;
      priority?: SupportTicketPriority;
      assignedToUserId?: string | null;
    },
  ) {
    if (!accessToken) return;
    setError(null);
    try {
      await supportApi.updateTicket(accessToken, ticketId, payload);
      setBanner('Support ticket updated.');
      await reloadAll();
      await selectTicket(ticketId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update ticket.');
    }
  }

  const ticketStatusTabs = [
    { key: 'ALL', label: 'All', count: tickets.length },
    {
      key: SupportTicketStatus.OPEN,
      label: 'Open',
      count: tickets.filter((t) => t.status === SupportTicketStatus.OPEN).length,
    },
    {
      key: SupportTicketStatus.IN_PROGRESS,
      label: 'In Progress',
      count: tickets.filter((t) => t.status === SupportTicketStatus.IN_PROGRESS)
        .length,
    },
    {
      key: SupportTicketStatus.RESOLVED,
      label: 'Resolved',
      count: tickets.filter((t) => t.status === SupportTicketStatus.RESOLVED)
        .length,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={ticketStatusTabs}
            activeTab={ticketStatusFilter}
            onChange={setTicketStatusFilter}
          />
          <div className="flex flex-wrap items-center gap-2">
            <ExportButton
              disabled={filteredTickets.length === 0}
              onExport={() =>
                exportRowsToCsv(
                  'kid-t-support-tickets',
                  ['Subject', 'Category', 'Priority', 'Status', 'Created By', 'Replies'],
                  filteredTickets.map((t) => [
                    t.subject,
                    t.category,
                    t.priority,
                    t.status,
                    t.createdBy.displayName,
                    t.messageCount,
                  ]),
                )
              }
            />
            <button
              type="button"
              onClick={() => setShowNewTicket((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>New Ticket</span>
            </button>
          </div>
        </div>

        <FilterBar
          searchValue={ticketSearch}
          onSearchChange={setTicketSearch}
          searchPlaceholder="Search subject, parent, category..."
          filters={[
            {
              label: 'Priority',
              value: ticketPriorityFilter,
              onChange: setTicketPriorityFilter,
              options: [
                { label: 'All Priorities', value: 'ALL' },
                ...Object.values(SupportTicketPriority).map((pr) => ({
                  label: pr,
                  value: pr,
                })),
              ],
            },
          ]}
          rightSlot={
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={assignedToMeOnly}
                onChange={(e) => setAssignedToMeOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              Assigned to me
            </label>
          }
        />
      </div>

      {showNewTicket && (
        <form
          onSubmit={handleCreateTicket}
          className="grid grid-cols-1 gap-3.5 rounded-2xl border border-[#26043A]/20 bg-white p-5 shadow-card sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as SupportTicketCategory)
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              {Object.values(SupportTicketCategory).map((c) => (
                <option key={c} value={c}>
                  {c.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Priority
            </label>
            <select
              value={newPriority}
              onChange={(e) =>
                setNewPriority(e.target.value as SupportTicketPriority)
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              {Object.values(SupportTicketPriority).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          {canManageSupport && externalMembers.length > 0 && (
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                On Behalf Of (Parent or Auto Driver — optional)
              </label>
              <select
                value={newOnBehalfUserId}
                onChange={(e) => setNewOnBehalfUserId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">Logged by current staff ({principal.role})</option>
                {externalMembers.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.displayName} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Subject
              <RequiredStar />
            </label>
            <input
              required
              minLength={4}
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Brief summary of the parent/driver support issue"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description (AES-256-GCM encrypted at rest)
              <RequiredStar />
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Include ride details, stop name, or troubleshooting notes..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setShowNewTicket(false)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#059669] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Ticket'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title={`Tickets (${filteredTickets.length})`}
          className="lg:col-span-5"
        >
          {filteredTickets.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No tickets match the current filters.
            </p>
          ) : (
            <div className="max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
              {filteredTickets.map((t) => {
                const active = selectedTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void selectTicket(t.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-[#26043A] bg-[#F3E8FF]/60 ring-1 ring-[#26043A]/15'
                        : 'border-slate-100 bg-slate-50/70 hover:border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">
                        {t.subject}
                      </p>
                      <StatusBadge value={t.priority} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                      {t.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span>
                        {t.createdBy.displayName} · {t.messageCount} replies
                      </span>
                      <StatusBadge value={t.status} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard className="lg:col-span-7">
          {!selectedTicket ? (
            <div className="flex h-80 flex-col items-center justify-center gap-2 text-center text-slate-400">
              <SupportIcon className="h-8 w-8 text-slate-300" />
              <p className="text-xs font-medium">
                Select a ticket from the queue to inspect conversation and update
                status.
              </p>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#F3E8FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#26043A]">
                        {selectedTicket.category}
                      </span>
                      <StatusBadge value={selectedTicket.priority} />
                      <StatusBadge value={selectedTicket.status} />
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {selectedTicket.subject}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Opened by{' '}
                      <strong>{selectedTicket.createdBy.displayName}</strong>{' '}
                      {selectedTicket.createdBy.role
                        ? `(${selectedTicket.createdBy.role})`
                        : ''}{' '}
                      · {new Date(selectedTicket.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {canManageSupport && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Ticket status"
                        value={selectedTicket.status}
                        onChange={(e) =>
                          void handleUpdateTicketMeta(selectedTicket.id, {
                            status: e.target.value as SupportTicketStatus,
                          })
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
                      >
                        {Object.values(SupportTicketStatus).map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Ticket priority"
                        value={selectedTicket.priority}
                        onChange={(e) =>
                          void handleUpdateTicketMeta(selectedTicket.id, {
                            priority: e.target.value as SupportTicketPriority,
                          })
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
                      >
                        {Object.values(SupportTicketPriority).map((pr) => (
                          <option key={pr} value={pr}>
                            {pr}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Ticket assignee"
                        value={selectedTicket.assignedTo?.id ?? ''}
                        onChange={(e) =>
                          void handleUpdateTicketMeta(selectedTicket.id, {
                            assignedToUserId: e.target.value || null,
                          })
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
                      >
                        <option value="">Unassigned</option>
                        {staffMembers.map((m) => (
                          <option key={m.user.id} value={m.user.id}>
                            {m.user.displayName}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs text-slate-700">
                  {selectedTicket.description}
                </div>

                <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                  {(selectedTicket.messages ?? []).length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      No replies yet. Send a response below.
                    </p>
                  ) : (
                    (selectedTicket.messages ?? []).map((m) => {
                      const isSelf = m.senderUserId === principal.userId;
                      return (
                        <div
                          key={m.id}
                          className={`rounded-xl border p-3 text-xs ${
                            isSelf
                              ? 'border-[#00C853]/30 bg-[#E6FBF0]/60'
                              : 'border-slate-100 bg-white'
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-900">
                              {m.senderName}{' '}
                              {m.senderRole ? (
                                <span className="font-normal text-slate-400">
                                  ({m.senderRole})
                                </span>
                              ) : null}
                            </span>
                            <span className="text-slate-400">
                              {new Date(m.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-slate-700">{m.message}</p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <form
                onSubmit={handleReply}
                className="flex gap-2 border-t border-slate-100 pt-3"
              >
                <input
                  type="text"
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write an encrypted support response..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting || !replyText.trim()}
                  className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:opacity-50"
                >
                  Send Reply
                </button>
              </form>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
