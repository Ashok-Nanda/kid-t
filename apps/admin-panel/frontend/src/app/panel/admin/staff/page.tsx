'use client';

import React, { FormEvent, useMemo, useState } from 'react';
import { hasPermission, OrganizationRole, Permission } from '@kid-t/shared';
import { adminApi } from '@/lib/api-client';
import { PlusIcon } from '@/components/Icons';
import {
  AvatarBadge,
  DataTable,
  ExportButton,
  exportRowsToCsv,
  FieldLabel,
  FilterBar,
  SectionCard,
  StatusBadge,
  TableActionButton,
  TableActions,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

const STAFF_ROLES = [
  'PLATFORM_ADMIN',
  'ORG_ADMIN',
  'SUPPORT_AGENT',
  'SAFETY_REVIEWER',
  'TRANSPORT_COORDINATOR',
];

export default function StaffPage() {
  const { accessToken, principal, members, reloadAll, setBanner, setError } =
    usePanel();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffRole, setStaffRole] = useState<OrganizationRole>(
    OrganizationRole.SUPPORT_AGENT,
  );

  const staffMembers = useMemo(
    () => members.filter((m) => STAFF_ROLES.includes(m.role)),
    [members],
  );

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffMembers.filter((m) => {
      if (roleFilter !== 'ALL' && m.role !== roleFilter) return false;
      if (q && !m.user.displayName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [staffMembers, roleFilter, searchQuery]);

  if (!principal || !accessToken) return null;

  const canManageUsers = hasPermission(principal.role, Permission.USER_MANAGE);

  async function handleCreateStaff(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.createMember(accessToken, {
        displayName: staffName.trim(),
        email: staffEmail.trim(),
        ...(staffPhone.trim() ? { phone: staffPhone.trim() } : {}),
        role: staffRole,
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPhone('');
      setShowAddStaff(false);
      setBanner(`Added staff member with role ${staffRole}.`);
      await reloadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add staff member.',
      );
    }
  }

  async function handleUpdateMember(
    membershipId: string,
    payload: { role?: OrganizationRole; status?: 'ACTIVE' | 'REVOKED' },
  ) {
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.updateMember(accessToken, membershipId, payload);
      setBanner('Staff membership updated.');
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update member.');
    }
  }

  return (
    <SectionCard
      title={`Staff & Role Management (${staffMembers.length})`}
      subtitle="Assign Admin, Support Agent, Safety Reviewer, or Transport Coordinator roles"
      actions={
        <>
          <ExportButton
            disabled={filteredStaff.length === 0}
            onExport={() =>
              exportRowsToCsv(
                'kid-t-staff',
                ['Staff Member', 'Role', 'Status', 'Joined'],
                filteredStaff.map((m) => [
                  m.user.displayName,
                  m.role,
                  m.status,
                  new Date(m.createdAt).toLocaleDateString(),
                ]),
              )
            }
          />
          {canManageUsers && (
            <button
              type="button"
              onClick={() => setShowAddStaff((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Staff Member</span>
            </button>
          )}
        </>
      }
    >
      {showAddStaff && canManageUsers && (
        <form
          onSubmit={handleCreateStaff}
          className="mb-5 grid grid-cols-1 items-end gap-3 rounded-xl border border-purple-200 bg-purple-50/50 p-4 sm:grid-cols-5"
        >
          <div>
            <FieldLabel required>Full Name</FieldLabel>
            <input
              required
              placeholder="Full Name"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <FieldLabel required>Staff Email</FieldLabel>
            <input
              required
              type="email"
              placeholder="Staff Email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <FieldLabel>Phone</FieldLabel>
            <input
              type="tel"
              placeholder="Optional"
              value={staffPhone}
              onChange={(e) => setStaffPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <FieldLabel required>Role</FieldLabel>
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as OrganizationRole)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value={OrganizationRole.SUPPORT_AGENT}>SUPPORT_AGENT</option>
              <option value={OrganizationRole.SAFETY_REVIEWER}>
                SAFETY_REVIEWER
              </option>
              <option value={OrganizationRole.TRANSPORT_COORDINATOR}>
                TRANSPORT_COORDINATOR
              </option>
              <option value={OrganizationRole.ORG_ADMIN}>ORG_ADMIN</option>
            </select>
          </div>
          <button
            type="submit"
            className="h-[34px] rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Add Staff
          </button>
        </form>
      )}

      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search staff by name..."
        filters={[
          {
            label: 'Role',
            value: roleFilter,
            onChange: setRoleFilter,
            options: [
              { label: 'All Roles', value: 'ALL' },
              { label: 'ORG_ADMIN', value: 'ORG_ADMIN' },
              { label: 'SUPPORT_AGENT', value: 'SUPPORT_AGENT' },
              { label: 'SAFETY_REVIEWER', value: 'SAFETY_REVIEWER' },
              { label: 'TRANSPORT_COORDINATOR', value: 'TRANSPORT_COORDINATOR' },
            ],
          },
        ]}
      />

      <DataTable
        rows={filteredStaff}
        rowKey={(m) => m.id}
        emptyMessage="No staff members match the current filters."
        columns={[
          {
            key: 'member',
            header: 'Staff Member',
            sortValue: (m) => m.user.displayName,
            render: (m) => {
              const isSelf = m.user.id === principal.userId;
              return (
                <div className="flex items-center gap-2.5">
                  <AvatarBadge name={m.user.displayName} />
                  <span className="font-semibold text-[#111315]">
                    {m.user.displayName}
                    {isSelf && (
                      <span className="ml-1.5 text-[10px] text-[#16A34A]">
                        (You)
                      </span>
                    )}
                  </span>
                </div>
              );
            },
          },
          {
            key: 'role',
            header: 'Role',
            sortValue: (m) => m.role,
            render: (m) => {
              const isSelf = m.user.id === principal.userId;
              return canManageUsers && !isSelf ? (
                <select
                  value={m.role}
                  onChange={(e) =>
                    void handleUpdateMember(m.id, {
                      role: e.target.value as OrganizationRole,
                    })
                  }
                  className="h-8 rounded-lg border border-[#E8E8E4] bg-white px-2 text-xs font-medium text-[#111315]"
                >
                  <option value={OrganizationRole.ORG_ADMIN}>ORG_ADMIN</option>
                  <option value={OrganizationRole.SUPPORT_AGENT}>
                    SUPPORT_AGENT
                  </option>
                  <option value={OrganizationRole.SAFETY_REVIEWER}>
                    SAFETY_REVIEWER
                  </option>
                  <option value={OrganizationRole.TRANSPORT_COORDINATOR}>
                    TRANSPORT_COORDINATOR
                  </option>
                </select>
              ) : (
                <span className="font-mono font-semibold text-[#111315]">
                  {m.role}
                </span>
              );
            },
          },
          {
            key: 'status',
            header: 'Status',
            sortValue: (m) => m.status,
            render: (m) => <StatusBadge value={m.status} />,
          },
          {
            key: 'joined',
            header: 'Joined',
            sortValue: (m) => new Date(m.createdAt).getTime(),
            cellClassName: 'text-[#8C939D]',
            render: (m) => new Date(m.createdAt).toLocaleDateString(),
          },
          {
            key: 'manage',
            header: 'Manage',
            align: 'right',
            hideable: false,
            render: (m) => {
              const isSelf = m.user.id === principal.userId;
              if (!canManageUsers || isSelf) return null;
              return (
                <TableActions>
                  <TableActionButton
                    label={m.status === 'ACTIVE' ? 'Revoke' : 'Reactivate'}
                    tone={m.status === 'ACTIVE' ? 'danger' : 'success'}
                    onClick={() =>
                      void handleUpdateMember(m.id, {
                        status: m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE',
                      })
                    }
                  />
                </TableActions>
              );
            },
          },
        ]}
      />
    </SectionCard>
  );
}
