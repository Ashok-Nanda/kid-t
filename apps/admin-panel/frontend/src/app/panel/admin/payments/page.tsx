'use client';

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  paymentsApi,
  type AdminPaymentTransactionRecord,
  type AdminPaymentsMonitorResponse,
  type Customer360Record,
} from '@/lib/api-client';
import {
  AlertTriangleIcon,
  BellIcon,
  CheckCircleIcon,
  CreditCardIcon,
  EyeIcon,
  RefreshIcon,
  UsersIcon,
} from '@/components/Icons';
import {
  AvatarBadge,
  DataTable,
  ExportButton,
  exportRowsToCsv,
  FilterBar,
  RequiredStar,
  SectionCard,
  StatCard,
  StatusBadge,
  TableActionButton,
  TableActions,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

type PaymentsTab = 'payment-required' | 'customers' | 'subscriptions' | 'transactions';
type ManualSource = 'UPI_MANUAL' | 'CASH' | 'ADMIN_MANUAL' | 'COMPLIMENTARY';

const PAGE_SIZE = 8;
const MONTHLY_PRICE_INR = 29;

export default function PaymentsAndCustomersPage() {
  const { accessToken, principal, setBanner, setError } = usePanel();

  const [monitor, setMonitor] = useState<AdminPaymentsMonitorResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const [activeTab, setActiveTab] = useState<PaymentsTab>('payment-required');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Record Manual Payment Modal
  const [manualTarget, setManualTarget] = useState<{
    childId: string;
    childName: string;
    childCode: string;
    parentUserId?: string | null;
    parentName: string;
  } | null>(null);
  const [manualMonths, setManualMonths] = useState(1);
  const [manualSource, setManualSource] = useState<ManualSource>('UPI_MANUAL');
  const [manualRef, setManualRef] = useState('');
  const [manualNote, setManualNote] = useState('');

  // Customer 360° Slide-Over Drawer
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );

  // Refund Modal
  const [refundTarget, setRefundTarget] =
    useState<AdminPaymentTransactionRecord | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundRevokeSub, setRefundRevokeSub] = useState(false);

  const loadMonitor = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await paymentsApi.getMonitor(accessToken);
      setMonitor(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load payments and customer billing data.',
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, setError]);

  useEffect(() => {
    void loadMonitor();
  }, [loadMonitor]);

  function handleTabChange(next: PaymentsTab) {
    setActiveTab(next);
    setSearchQuery('');
    setStatusFilter('ALL');
    setSourceFilter('ALL');
    setPage(1);
  }

  const q = searchQuery.trim().toLowerCase();

  const filteredPaymentRequired = useMemo(() => {
    return (monitor?.paymentRequired ?? []).filter((r) => {
      if (statusFilter !== 'ALL' && r.urgency !== statusFilter) return false;
      if (
        q &&
        !r.childName.toLowerCase().includes(q) &&
        !r.childCode.toLowerCase().includes(q) &&
        !r.parentName.toLowerCase().includes(q) &&
        !r.pickupZone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [monitor, statusFilter, q]);

  const filteredCustomers = useMemo(() => {
    return (monitor?.customers ?? []).filter((c) => {
      if (statusFilter !== 'ALL' && c.billingHealth !== statusFilter)
        return false;
      if (
        q &&
        !c.displayName.toLowerCase().includes(q) &&
        !c.children.some(
          (ch) =>
            ch.childName.toLowerCase().includes(q) ||
            ch.childCode.toLowerCase().includes(q),
        )
      ) {
        return false;
      }
      return true;
    });
  }, [monitor, statusFilter, q]);

  const filteredSubscriptions = useMemo(() => {
    return (monitor?.subscriptions ?? []).filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (sourceFilter !== 'ALL' && s.source !== sourceFilter) return false;
      if (
        q &&
        !s.childName.toLowerCase().includes(q) &&
        !s.childCode.toLowerCase().includes(q) &&
        !s.parentName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [monitor, statusFilter, sourceFilter, q]);

  const filteredTransactions = useMemo(() => {
    return (monitor?.recentPayments ?? []).filter((tx) => {
      if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
      if (
        q &&
        !tx.parentName.toLowerCase().includes(q) &&
        !tx.childName.toLowerCase().includes(q) &&
        !tx.receipt.toLowerCase().includes(q) &&
        !(tx.razorpayOrderId ?? '').toLowerCase().includes(q) &&
        !(tx.razorpayPaymentId ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [monitor, statusFilter, q]);

  const selectedCustomer: Customer360Record | null = useMemo(() => {
    if (!selectedCustomerId || !monitor) return null;
    return (
      monitor.customers.find((c) => c.parentUserId === selectedCustomerId) ??
      null
    );
  }, [selectedCustomerId, monitor]);

  const selectedCustomerTxns = useMemo(() => {
    if (!selectedCustomer || !monitor) return [];
    return monitor.recentPayments.filter(
      (tx) => tx.parentUserId === selectedCustomer.parentUserId,
    );
  }, [selectedCustomer, monitor]);

  if (!accessToken || !principal) return null;

  async function handleSubmitManualPayment(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !manualTarget) return;
    setBusyAction(true);
    setError(null);
    try {
      const res = await paymentsApi.activateManual(accessToken, {
        childId: manualTarget.childId,
        parentUserId: manualTarget.parentUserId ?? undefined,
        months: manualMonths,
        source: manualSource,
        referenceNumber: manualRef.trim() || undefined,
        note: manualNote.trim() || undefined,
      });
      setBanner(
        `Activated ${manualTarget.childName} for ${manualMonths} mo (₹${res.amountInr}, ref ${res.receipt}).`,
      );
      setManualTarget(null);
      setManualMonths(1);
      setManualRef('');
      setManualNote('');
      await loadMonitor();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to activate subscription.',
      );
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSendReminder(payload: {
    parentUserId?: string;
    childCode?: string;
    sendToAllDue?: boolean;
  }) {
    if (!accessToken) return;
    setBusyAction(true);
    setError(null);
    try {
      const res = await paymentsApi.sendReminder(accessToken, payload);
      setBanner(
        res.sentCount === 0
          ? 'No eligible linked parents to remind.'
          : `Sent privacy-safe payment reminder to ${res.sentCount} parent${res.sentCount > 1 ? 's' : ''}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to send payment reminder.',
      );
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSubscriptionStatus(
    subscriptionId: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED',
  ) {
    if (!accessToken) return;
    setBusyAction(true);
    setError(null);
    try {
      await paymentsApi.updateSubscriptionStatus(accessToken, subscriptionId, {
        status,
        reason: `Updated via Admin Payments Desk (${status})`,
      });
      setBanner(`Subscription marked ${status}.`);
      await loadMonitor();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update subscription.',
      );
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSubmitRefund(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !refundTarget || !refundReason.trim()) return;
    setBusyAction(true);
    setError(null);
    try {
      await paymentsApi.refundPayment(accessToken, refundTarget.id, {
        reason: refundReason.trim(),
        revokeSubscription: refundRevokeSub,
      });
      setBanner(
        `Refunded ₹${refundTarget.amountInr} (${refundTarget.receipt}).`,
      );
      setRefundTarget(null);
      setRefundReason('');
      setRefundRevokeSub(false);
      await loadMonitor();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to process refund.',
      );
    } finally {
      setBusyAction(false);
    }
  }

  const summary = monitor?.summary;
  const conversionPct =
    summary && summary.totalCustomersCount > 0
      ? Math.round(
          (summary.payingCustomersCount / summary.totalCustomersCount) * 100,
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Payment Required"
          value={summary?.paymentRequiredCount ?? 0}
          hint={`${summary?.expiredCount ?? 0} expired · ${summary?.unsubscribedCount ?? 0} unsubscribed · ${summary?.expiringSoonCount ?? 0} expiring`}
          tone={(summary?.paymentRequiredCount ?? 0) > 0 ? 'rose' : 'emerald'}
          icon={<AlertTriangleIcon className="h-5 w-5 text-rose-600" />}
          onClick={() => handleTabChange('payment-required')}
        />
        <StatCard
          label="Monthly Recurring (MRR)"
          value={`₹${summary?.mrrInr ?? 0}`}
          hint={`${(summary?.activeCount ?? 0) + (summary?.expiringSoonCount ?? 0)} active ₹29/mo plans`}
          tone="emerald"
          icon={<CreditCardIcon className="h-5 w-5 text-[#059669]" />}
          onClick={() => handleTabChange('subscriptions')}
        />
        <StatCard
          label="Total Collected"
          value={`₹${summary?.totalRevenueInr ?? 0}`}
          hint={`${summary?.paidTransactionsCount ?? 0} paid transactions`}
          tone="plum"
          icon={<CheckCircleIcon className="h-5 w-5 text-[#26043A]" />}
          onClick={() => handleTabChange('transactions')}
        />
        <StatCard
          label="Paying Customers"
          value={`${summary?.payingCustomersCount ?? 0} / ${summary?.totalCustomersCount ?? 0}`}
          hint={`${conversionPct}% paid conversion · ${summary?.referralFreeCount ?? 0} referral free`}
          tone="default"
          icon={<UsersIcon className="h-5 w-5 text-[#26043A]" />}
          onClick={() => handleTabChange('customers')}
        />
        <StatCard
          label="Failed & Refunded"
          value={
            (summary?.failedTransactionsCount ?? 0) +
            (summary?.refundedTransactionsCount ?? 0)
          }
          hint={`${summary?.failedTransactionsCount ?? 0} failed · ${summary?.refundedTransactionsCount ?? 0} refunded`}
          tone={
            (summary?.failedTransactionsCount ?? 0) > 0 ? 'amber' : 'default'
          }
          icon={<BellIcon className="h-5 w-5 text-amber-600" />}
          onClick={() => handleTabChange('transactions')}
        />
      </div>

      {/* Main Tabbed Workspace */}
      <SectionCard
        title="Billing, Payment Required Queue & Customer Management"
        subtitle="Manage ₹29/month child safety subscriptions, offline UPI/Cash renewals, parent reminders, and payment reconciliation"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(summary?.paymentRequiredCount ?? 0) > 0 && (
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void handleSendReminder({ sendToAllDue: true })}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
              >
                <BellIcon className="h-3.5 w-3.5" />
                <span>
                  Remind All Due ({summary?.paymentRequiredCount ?? 0})
                </span>
              </button>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadMonitor()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshIcon
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Sync</span>
            </button>
          </div>
        }
      >
        <div className="mb-5">
          <Tabs
            activeTab={activeTab}
            onChange={handleTabChange}
            tabs={[
              {
                key: 'payment-required',
                label: 'Payment Required',
                count: monitor?.paymentRequired.length ?? 0,
              },
              {
                key: 'customers',
                label: 'Customer 360°',
                count: monitor?.customers.length ?? 0,
              },
              {
                key: 'subscriptions',
                label: 'Subscriptions',
                count: monitor?.subscriptions.length ?? 0,
              },
              {
                key: 'transactions',
                label: 'Transactions',
                count: monitor?.recentPayments.length ?? 0,
              },
            ]}
          />
        </div>

        {/* TAB 1: PAYMENT REQUIRED QUEUE */}
        {activeTab === 'payment-required' && (
          <>
            <FilterBar
              searchValue={searchQuery}
              onSearchChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchPlaceholder="Search child, code, parent, or zone..."
              filters={[
                {
                  label: 'Urgency',
                  value: statusFilter,
                  onChange: (v) => {
                    setStatusFilter(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Due', value: 'ALL' },
                    { label: 'Expired', value: 'EXPIRED' },
                    { label: 'Suspended', value: 'SUSPENDED' },
                    { label: 'Unsubscribed', value: 'UNSUBSCRIBED' },
                    { label: 'Expiring Soon (≤5d)', value: 'EXPIRING_SOON' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredPaymentRequired.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-payment-required',
                      [
                        'Child',
                        'Code',
                        'Zone',
                        'Parent',
                        'Urgency',
                        'Days Left',
                        'Amount Due (INR)',
                      ],
                      filteredPaymentRequired.map((r) => [
                        r.childName,
                        r.childCode,
                        r.pickupZone,
                        r.parentName,
                        r.urgency,
                        r.daysRemaining,
                        r.amountDueInr,
                      ]),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredPaymentRequired.slice(
                (page - 1) * PAGE_SIZE,
                page * PAGE_SIZE,
              )}
              rowKey={(r) => r.childId}
              emptyMessage="All active children have healthy subscriptions — no payment actions required!"
              pagination={{
                totalItems: filteredPaymentRequired.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'child',
                  header: 'Child',
                  render: (r) => (
                    <div className="flex items-center gap-2.5">
                      <AvatarBadge name={r.childName} />
                      <div>
                        <p className="font-semibold text-slate-900">
                          {r.childName}
                        </p>
                        <p className="font-mono text-[10px] text-slate-500">
                          {r.childCode} · {r.pickupZone}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'parent',
                  header: 'Parent / Customer',
                  render: (r) => (
                    <span className="font-medium text-slate-800">
                      {r.parentName}
                    </span>
                  ),
                },
                {
                  key: 'urgency',
                  header: 'Payment Status',
                  render: (r) => <StatusBadge value={r.urgency} />,
                },
                {
                  key: 'expiry',
                  header: 'Expiry / Remaining',
                  render: (r) =>
                    r.expiresAt ? (
                      <div>
                        <p className="font-semibold text-slate-800">
                          {r.daysRemaining > 0
                            ? `${r.daysRemaining}d left`
                            : 'Overdue'}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(r.expiresAt).toLocaleDateString()}
                        </p>
                      </div>
                    ) : (
                      <span className="text-slate-400">No active plan</span>
                    ),
                },
                {
                  key: 'due',
                  header: 'Amount Due',
                  cellClassName: 'font-mono font-bold text-[#26043A]',
                  render: (r) => `₹${r.amountDueInr}/mo`,
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (r) => (
                    <TableActions>
                      <TableActionButton
                        label="Record Payment"
                        tone="success"
                        disabled={busyAction}
                        onClick={() => {
                          setManualTarget({
                            childId: r.childId,
                            childName: r.childName,
                            childCode: r.childCode,
                            parentUserId: r.parentUserId,
                            parentName: r.parentName,
                          });
                          setManualMonths(1);
                          setManualSource('UPI_MANUAL');
                        }}
                      />
                      {r.parentUserId && (
                        <TableActionButton
                          label="Remind"
                          tone="warning"
                          disabled={busyAction}
                          onClick={() =>
                            void handleSendReminder({
                              parentUserId: r.parentUserId!,
                              childCode: r.childCode,
                            })
                          }
                        />
                      )}
                      {r.parentUserId && (
                        <TableActionButton
                          label="360°"
                          tone="primary"
                          icon={<EyeIcon className="h-3.5 w-3.5" />}
                          onClick={() => setSelectedCustomerId(r.parentUserId)}
                        />
                      )}
                    </TableActions>
                  ),
                },
              ]}
            />
          </>
        )}

        {/* TAB 2: CUSTOMER 360° MANAGEMENT */}
        {activeTab === 'customers' && (
          <>
            <FilterBar
              searchValue={searchQuery}
              onSearchChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchPlaceholder="Search customer name or linked child..."
              filters={[
                {
                  label: 'Billing Health',
                  value: statusFilter,
                  onChange: (v) => {
                    setStatusFilter(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Health', value: 'ALL' },
                    { label: 'Action Required', value: 'ACTION_REQUIRED' },
                    { label: 'Expiring Soon', value: 'EXPIRING_SOON' },
                    { label: 'Good Standing', value: 'GOOD_STANDING' },
                    { label: 'No Plan', value: 'NO_PLAN' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredCustomers.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-customers-billing',
                      [
                        'Customer',
                        'Membership',
                        'Children',
                        'Active Plans',
                        'LTV (INR)',
                        'Referral Points',
                        'Billing Health',
                      ],
                      filteredCustomers.map((c) => [
                        c.displayName,
                        c.membershipStatus,
                        c.totalChildren,
                        c.activeSubscriptions,
                        c.totalPaidInr,
                        c.referralPoints,
                        c.billingHealth,
                      ]),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredCustomers.slice(
                (page - 1) * PAGE_SIZE,
                page * PAGE_SIZE,
              )}
              rowKey={(c) => c.parentUserId}
              emptyMessage="No customers match the current filters."
              onRowClick={(c) => setSelectedCustomerId(c.parentUserId)}
              pagination={{
                totalItems: filteredCustomers.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'customer',
                  header: 'Customer (Parent)',
                  render: (c) => (
                    <div className="flex items-center gap-2.5">
                      <AvatarBadge name={c.displayName} />
                      <div>
                        <p className="font-semibold text-slate-900">
                          {c.displayName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Joined {new Date(c.joinedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'children',
                  header: 'Children / Active',
                  render: (c) => (
                    <div>
                      <p className="font-semibold text-slate-800">
                        {c.activeSubscriptions} / {c.totalChildren} active
                      </p>
                      {c.paymentRequiredChildren > 0 && (
                        <p className="text-[10px] font-semibold text-rose-600">
                          {c.paymentRequiredChildren} payment required
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'ltv',
                  header: 'Lifetime Value',
                  render: (c) => (
                    <div>
                      <p className="font-mono font-bold text-[#059669]">
                        ₹{c.totalPaidInr}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {c.paidTransactionsCount} payment(s)
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'points',
                  header: 'Referral Pts',
                  cellClassName: 'font-mono font-semibold text-[#26043A]',
                  render: (c) => `${c.referralPoints} pts`,
                },
                {
                  key: 'health',
                  header: 'Billing Health',
                  render: (c) => (
                    <StatusBadge
                      value={
                        c.billingHealth === 'GOOD_STANDING'
                          ? 'ACTIVE'
                          : c.billingHealth === 'EXPIRING_SOON'
                            ? 'PENDING'
                            : c.billingHealth === 'NO_PLAN'
                              ? 'UNAVAILABLE'
                              : 'EXPIRED'
                      }
                    />
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (c) => (
                    <TableActions>
                      <TableActionButton
                        label="Inspect 360°"
                        tone="primary"
                        icon={<EyeIcon className="h-3.5 w-3.5" />}
                        onClick={() => setSelectedCustomerId(c.parentUserId)}
                      />
                      {c.paymentRequiredChildren > 0 && (
                        <TableActionButton
                          label="Remind"
                          tone="warning"
                          disabled={busyAction}
                          onClick={() =>
                            void handleSendReminder({
                              parentUserId: c.parentUserId,
                            })
                          }
                        />
                      )}
                    </TableActions>
                  ),
                },
              ]}
            />
          </>
        )}

        {/* TAB 3: SUBSCRIPTIONS LEDGER */}
        {activeTab === 'subscriptions' && (
          <>
            <FilterBar
              searchValue={searchQuery}
              onSearchChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchPlaceholder="Search by child, code, or parent..."
              filters={[
                {
                  label: 'Status',
                  value: statusFilter,
                  onChange: (v) => {
                    setStatusFilter(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Status', value: 'ALL' },
                    { label: 'Active', value: 'ACTIVE' },
                    { label: 'Expiring Soon', value: 'EXPIRING_SOON' },
                    { label: 'Expired', value: 'EXPIRED' },
                    { label: 'Suspended', value: 'SUSPENDED' },
                    { label: 'Cancelled', value: 'CANCELLED' },
                  ],
                },
                {
                  label: 'Source',
                  value: sourceFilter,
                  onChange: (v) => {
                    setSourceFilter(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Sources', value: 'ALL' },
                    { label: 'Razorpay', value: 'RAZORPAY' },
                    { label: 'Referral Free', value: 'REFERRAL_FREE' },
                    { label: 'UPI Manual', value: 'UPI_MANUAL' },
                    { label: 'Cash', value: 'CASH' },
                    { label: 'Admin Manual', value: 'ADMIN_MANUAL' },
                    { label: 'Complimentary', value: 'COMPLIMENTARY' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredSubscriptions.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-subscriptions',
                      [
                        'Child',
                        'Code',
                        'Parent',
                        'Plan',
                        'Source',
                        'Amount (INR)',
                        'Status',
                        'Days Left',
                        'Expires At',
                      ],
                      filteredSubscriptions.map((s) => [
                        s.childName,
                        s.childCode,
                        s.parentName,
                        s.planCode,
                        s.source,
                        s.amountInr,
                        s.status,
                        s.daysRemaining,
                        s.expiresAt,
                      ]),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredSubscriptions.slice(
                (page - 1) * PAGE_SIZE,
                page * PAGE_SIZE,
              )}
              rowKey={(s) => s.id}
              emptyMessage="No subscriptions match the current filters."
              pagination={{
                totalItems: filteredSubscriptions.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'child',
                  header: 'Child',
                  render: (s) => (
                    <div className="flex items-center gap-2.5">
                      <AvatarBadge name={s.childName} />
                      <div>
                        <p className="font-semibold text-slate-900">
                          {s.childName}
                        </p>
                        <p className="font-mono text-[10px] text-slate-500">
                          {s.childCode}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'parent',
                  header: 'Parent',
                  cellClassName: 'font-medium text-slate-700',
                  render: (s) => s.parentName,
                },
                {
                  key: 'source',
                  header: 'Plan & Source',
                  render: (s) => (
                    <div>
                      <p className="font-semibold text-slate-800">
                        {s.planCode} · ₹{s.amountInr}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {s.source.replace(/_/g, ' ')}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'period',
                  header: 'Validity',
                  render: (s) => (
                    <div>
                      <p className="font-medium text-slate-700">
                        {new Date(s.startedAt).toLocaleDateString()} →{' '}
                        {new Date(s.expiresAt).toLocaleDateString()}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {s.daysRemaining} day(s) remaining
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (s) => <StatusBadge value={s.status} />,
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (s) => (
                    <TableActions>
                      <TableActionButton
                        label="Extend"
                        tone="success"
                        disabled={busyAction}
                        onClick={() => {
                          setManualTarget({
                            childId: s.childId,
                            childName: s.childName,
                            childCode: s.childCode,
                            parentUserId: s.parentUserId,
                            parentName: s.parentName,
                          });
                          setManualMonths(1);
                          setManualSource('UPI_MANUAL');
                        }}
                      />
                      {s.status === 'SUSPENDED' || s.status === 'CANCELLED' ? (
                        <TableActionButton
                          label="Reactivate"
                          tone="primary"
                          disabled={busyAction}
                          onClick={() =>
                            void handleSubscriptionStatus(s.id, 'ACTIVE')
                          }
                        />
                      ) : (
                        <TableActionButton
                          label="Suspend"
                          tone="danger"
                          disabled={busyAction}
                          onClick={() =>
                            void handleSubscriptionStatus(s.id, 'SUSPENDED')
                          }
                        />
                      )}
                    </TableActions>
                  ),
                },
              ]}
            />
          </>
        )}

        {/* TAB 4: PAYMENT TRANSACTIONS & RECONCILIATION */}
        {activeTab === 'transactions' && (
          <>
            <FilterBar
              searchValue={searchQuery}
              onSearchChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchPlaceholder="Search receipt, Razorpay ID, parent, or child..."
              filters={[
                {
                  label: 'Status',
                  value: statusFilter,
                  onChange: (v) => {
                    setStatusFilter(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Status', value: 'ALL' },
                    { label: 'Paid', value: 'PAID' },
                    { label: 'Created', value: 'CREATED' },
                    { label: 'Failed', value: 'FAILED' },
                    { label: 'Refunded', value: 'REFUNDED' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredTransactions.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-payment-transactions',
                      [
                        'Receipt',
                        'Parent',
                        'Child',
                        'Provider',
                        'Amount (INR)',
                        'Status',
                        'Razorpay Order',
                        'Razorpay Payment',
                        'Created At',
                      ],
                      filteredTransactions.map((tx) => [
                        tx.receipt,
                        tx.parentName,
                        tx.childName,
                        tx.provider,
                        tx.amountInr,
                        tx.status,
                        tx.razorpayOrderId ?? '',
                        tx.razorpayPaymentId ?? '',
                        tx.createdAt,
                      ]),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredTransactions.slice(
                (page - 1) * PAGE_SIZE,
                page * PAGE_SIZE,
              )}
              rowKey={(tx) => tx.id}
              emptyMessage="No payment transactions recorded yet."
              pagination={{
                totalItems: filteredTransactions.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'receipt',
                  header: 'Receipt / Ref',
                  render: (tx) => (
                    <div>
                      <p className="font-mono font-bold text-slate-900">
                        {tx.receipt}
                      </p>
                      {tx.razorpayPaymentId && (
                        <p className="font-mono text-[10px] text-slate-400">
                          {tx.razorpayPaymentId}
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'customer',
                  header: 'Customer & Child',
                  render: (tx) => (
                    <div>
                      <p className="font-semibold text-slate-900">
                        {tx.parentName}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Child: {tx.childName}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'provider',
                  header: 'Method',
                  cellClassName: 'text-slate-600',
                  render: (tx) => tx.provider.replace(/_/g, ' '),
                },
                {
                  key: 'amount',
                  header: 'Amount',
                  cellClassName: 'font-mono font-bold text-[#26043A]',
                  render: (tx) => `₹${tx.amountInr}`,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (tx) => (
                    <div>
                      <StatusBadge
                        value={tx.status === 'PAID' ? 'SUCCESS' : tx.status}
                      />
                      {tx.failureReason && (
                        <p className="mt-0.5 max-w-[180px] truncate text-[10px] text-rose-600">
                          {tx.failureReason}
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'date',
                  header: 'Timestamp',
                  cellClassName: 'text-slate-500',
                  render: (tx) =>
                    new Date(tx.paidAt ?? tx.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (tx) => (
                    <TableActions>
                      {tx.status === 'PAID' && (
                        <TableActionButton
                          label="Refund"
                          tone="danger"
                          disabled={busyAction}
                          onClick={() => {
                            setRefundTarget(tx);
                            setRefundReason('');
                            setRefundRevokeSub(false);
                          }}
                        />
                      )}
                    </TableActions>
                  ),
                },
              ]}
            />
          </>
        )}
      </SectionCard>

      {/* MODAL 1: Record Manual / Offline Payment & Activate */}
      {manualTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#26043A]/55 p-4 backdrop-blur-sm"
          onClick={() => setManualTarget(null)}
        >
          <form
            onSubmit={handleSubmitManualPayment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-[#26043A]">
                  Record Payment &amp; Activate Plan
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {manualTarget.childName} ({manualTarget.childCode}) · Parent:{' '}
                  {manualTarget.parentName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualTarget(null)}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Duration
                    <RequiredStar />
                  </label>
                  <select
                    value={manualMonths}
                    onChange={(e) => setManualMonths(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value={1}>1 Month (30 days)</option>
                    <option value={3}>3 Months (90 days)</option>
                    <option value={6}>6 Months (180 days)</option>
                    <option value={12}>12 Months (360 days)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Collection Method
                    <RequiredStar />
                  </label>
                  <select
                    value={manualSource}
                    onChange={(e) =>
                      setManualSource(e.target.value as ManualSource)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="UPI_MANUAL">UPI Manual</option>
                    <option value="CASH">Cash Collected</option>
                    <option value="ADMIN_MANUAL">Admin Override</option>
                    <option value="COMPLIMENTARY">Complimentary (₹0)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#FAF7FD] px-4 py-3 text-xs">
                <span className="font-semibold text-slate-600">
                  Total Amount to Record
                </span>
                <span className="font-mono text-lg font-extrabold text-[#26043A]">
                  ₹
                  {manualSource === 'COMPLIMENTARY'
                    ? 0
                    : manualMonths * MONTHLY_PRICE_INR}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  UTR / Receipt Reference (optional)
                </label>
                <input
                  type="text"
                  value={manualRef}
                  onChange={(e) => setManualRef(e.target.value)}
                  placeholder="e.g. UTR-4356129876"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Audit Note (optional)
                </label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="Collected by coordinator / parent support ticket"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setManualTarget(null)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="rounded-full bg-[#00C853] px-5 py-2 text-xs font-bold text-white shadow-mint hover:bg-[#059669] disabled:opacity-50"
              >
                {busyAction ? 'Processing...' : 'Confirm & Activate ✓'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: Issue Refund */}
      {refundTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#26043A]/55 p-4 backdrop-blur-sm"
          onClick={() => setRefundTarget(null)}
        >
          <form
            onSubmit={handleSubmitRefund}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-rose-700">
              Issue Payment Refund
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Receipt <strong className="font-mono">{refundTarget.receipt}</strong>{' '}
              · ₹{refundTarget.amountInr} · {refundTarget.parentName} (
              {refundTarget.childName})
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Refund Reason (for audit log)
                  <RequiredStar />
                </label>
                <textarea
                  required
                  minLength={3}
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Duplicate UPI transfer or parent cancellation request"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-rose-500 focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={refundRevokeSub}
                  onChange={(e) => setRefundRevokeSub(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Also cancel the linked child subscription immediately
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busyAction ? 'Refunding...' : 'Mark Refunded'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DRAWER: Customer 360° Inspector */}
      {selectedCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex justify-end bg-[#26043A]/45 backdrop-blur-xs"
          onClick={() => setSelectedCustomerId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <AvatarBadge name={selectedCustomer.displayName} size="md" />
                <div>
                  <h3 className="text-base font-bold text-[#26043A]">
                    {selectedCustomer.displayName}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Customer 360° · Joined{' '}
                    {new Date(selectedCustomer.joinedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Lifetime Value
                  </p>
                  <p className="mt-1 font-mono text-lg font-extrabold text-[#059669]">
                    ₹{selectedCustomer.totalPaidInr}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Active Plans
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#26043A]">
                    {selectedCustomer.activeSubscriptions} /{' '}
                    {selectedCustomer.totalChildren}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Referral Pts
                  </p>
                  <p className="mt-1 font-mono text-lg font-extrabold text-[#26043A]">
                    {selectedCustomer.referralPoints}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Linked Children &amp; Plans ({selectedCustomer.children.length})
                  </h4>
                  {selectedCustomer.paymentRequiredChildren > 0 && (
                    <TableActionButton
                      label="Send Renewal Reminder"
                      tone="warning"
                      disabled={busyAction}
                      onClick={() =>
                        void handleSendReminder({
                          parentUserId: selectedCustomer.parentUserId,
                        })
                      }
                    />
                  )}
                </div>
                {selectedCustomer.children.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                    No verified children linked yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedCustomer.children.map((ch) => (
                      <div
                        key={ch.childId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {ch.childName}{' '}
                            <span className="font-mono text-[10px] text-slate-500">
                              ({ch.childCode})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {ch.expiresAt
                              ? `Expires ${new Date(ch.expiresAt).toLocaleDateString()} (${ch.daysRemaining}d left)`
                              : 'No active subscription'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={ch.status} />
                          <TableActionButton
                            label="Pay / Extend"
                            tone="success"
                            onClick={() => {
                              setManualTarget({
                                childId: ch.childId,
                                childName: ch.childName,
                                childCode: ch.childCode,
                                parentUserId: selectedCustomer.parentUserId,
                                parentName: selectedCustomer.displayName,
                              });
                              setManualMonths(1);
                              setManualSource('UPI_MANUAL');
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Payment History ({selectedCustomerTxns.length})
                </h4>
                {selectedCustomerTxns.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                    No payments recorded for this customer yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomerTxns.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-xs shadow-2xs"
                      >
                        <div>
                          <p className="font-mono font-bold text-slate-800">
                            {tx.receipt} · ₹{tx.amountInr}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {tx.childName} · {tx.provider.replace(/_/g, ' ')} ·{' '}
                            {new Date(tx.paidAt ?? tx.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <StatusBadge
                          value={tx.status === 'PAID' ? 'SUCCESS' : tx.status}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
