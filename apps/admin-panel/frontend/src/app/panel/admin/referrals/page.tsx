'use client';

import React, { useMemo, useState } from 'react';
import {
  DataTable,
  ExportButton,
  exportRowsToCsv,
  FilterBar,
  SectionCard,
  StatusBadge,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

const PAGE_SIZE = 8;

export default function ReferralsPage() {
  const { referrals } = usePanel();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const filteredReferrals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return referrals.filter((r) => {
      if (statusFilter !== 'ALL' && r.status.toUpperCase() !== statusFilter) {
        return false;
      }
      if (
        q &&
        !r.referrer.displayName.toLowerCase().includes(q) &&
        !r.referredName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [referrals, statusFilter, searchQuery]);

  return (
    <SectionCard
      title={`Parent Referrals & Rewards (${referrals.length})`}
      subtitle="Track parent referral invitations, subscription activations, and reward points"
      actions={
        <ExportButton
          disabled={filteredReferrals.length === 0}
          onExport={() =>
            exportRowsToCsv(
              'kid-t-referrals',
              ['Referrer Parent', 'Invited Parent', 'Masked Contact', 'Points', 'Status', 'Created'],
              filteredReferrals.map((r) => [
                r.referrer.displayName,
                r.referredName,
                r.referredContactMasked,
                r.pointsAwarded,
                r.status,
                new Date(r.createdAt).toLocaleDateString(),
              ]),
            )
          }
        />
      }
    >
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search by referrer or invited parent..."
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
              { label: 'Subscribed', value: 'SUBSCRIBED' },
              { label: 'Pending', value: 'PENDING' },
            ],
          },
        ]}
      />

      <DataTable
        rows={filteredReferrals.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
        rowKey={(r) => r.id}
        emptyMessage="No parent referrals recorded yet."
        pagination={{
          totalItems: filteredReferrals.length,
          page,
          pageSize: PAGE_SIZE,
          onPageChange: setPage,
        }}
        columns={[
          {
            key: 'referrer',
            header: 'Referrer Parent',
            sortValue: (r) => r.referrer.displayName,
            cellClassName: 'font-semibold text-[#111315]',
            render: (r) => r.referrer.displayName,
          },
          {
            key: 'invited',
            header: 'Invited Parent',
            sortValue: (r) => r.referredName,
            cellClassName: 'text-[#5C626B]',
            render: (r) => r.referredName,
          },
          {
            key: 'contact',
            header: 'Masked Contact',
            sortValue: (r) => r.referredContactMasked,
            cellClassName: 'font-mono text-[#5C626B]',
            render: (r) => r.referredContactMasked,
          },
          {
            key: 'points',
            header: 'Points',
            sortValue: (r) => r.pointsAwarded,
            cellClassName: 'font-semibold text-[#15803D] tabular-nums',
            render: (r) => `${r.pointsAwarded} pts`,
          },
          {
            key: 'status',
            header: 'Status',
            sortValue: (r) => r.status,
            render: (r) => <StatusBadge value={r.status} />,
          },
          {
            key: 'created',
            header: 'Created',
            align: 'right',
            sortValue: (r) => new Date(r.createdAt).getTime(),
            cellClassName: 'text-[#8C939D]',
            render: (r) => new Date(r.createdAt).toLocaleDateString(),
          },
        ]}
      />
    </SectionCard>
  );
}
