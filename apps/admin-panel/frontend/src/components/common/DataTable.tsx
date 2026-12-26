'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDownIcon,
  ColumnsIcon,
  SlidersIcon,
} from '@/components/Icons';
import { TablePaginationFooter } from '@/components/TablePrimitives';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  headerClassName?: string;
  cellClassName?: string;
  sortValue?: (row: T) => string | number | Date | null | undefined;
  hideable?: boolean;
  render: (row: T) => React.ReactNode;
}

type SortDirection = 'asc' | 'desc';

function compareSortValues(
  a: string | number | Date | null | undefined,
  b: string | number | Date | null | undefined,
): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  emptyMessage = 'No records found.',
  onRowClick,
  pagination,
  enableControls = true,
  defaultDensity = 'comfortable',
  selectable = false,
  selectedKeys,
  onSelectionChange,
  bulkActions,
}: {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  pagination?: {
    totalItems: number;
    page: number;
    pageSize: number;
    onPageChange: (nextPage: number) => void;
  };
  enableControls?: boolean;
  defaultDensity?: 'comfortable' | 'compact';
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  bulkActions?: React.ReactNode;
}) {
  const [sortState, setSortState] = useState<{
    key: string;
    dir: SortDirection;
  } | null>(null);
  const [density, setDensity] = useState<'comfortable' | 'compact'>(
    defaultDensity,
  );
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [colMenuOpen, setColMenuOpen] = useState(false);

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumns.includes(c.key)),
    [columns, hiddenColumns],
  );

  const sortedRows = useMemo(() => {
    if (!sortState) return rows;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col?.sortValue) return rows;
    const getter = col.sortValue;
    const mult = sortState.dir === 'asc' ? 1 : -1;
    return [...rows].sort((ra, rb) => mult * compareSortValues(getter(ra), getter(rb)));
  }, [rows, columns, sortState]);

  function toggleSort(col: TableColumn<T>) {
    if (!col.sortValue) return;
    setSortState((prev) => {
      if (!prev || prev.key !== col.key) {
        return { key: col.key, dir: 'asc' };
      }
      if (prev.dir === 'asc') {
        return { key: col.key, dir: 'desc' };
      }
      return null;
    });
  }

  function toggleColumnVisibility(key: string) {
    setHiddenColumns((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  const allSelected =
    selectable &&
    sortedRows.length > 0 &&
    sortedRows.every((r) => selectedKeys?.includes(rowKey(r)));

  function toggleAllRows() {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange([]);
    } else {
      onSelectionChange(sortedRows.map((r) => rowKey(r)));
    }
  }

  function toggleSingleRow(key: string) {
    if (!onSelectionChange) return;
    const current = selectedKeys ?? [];
    if (current.includes(key)) {
      onSelectionChange(current.filter((k) => k !== key));
    } else {
      onSelectionChange([...current, key]);
    }
  }

  const cellPadY = density === 'compact' ? 'py-2' : 'py-3';
  const hideableColumns = columns.filter(
    (c) => c.hideable !== false && c.key !== 'actions',
  );

  return (
    <div>
      {/* Bulk Selection Strip or Minimal Table Controls */}
      {((selectable && selectedKeys && selectedKeys.length > 0) ||
        (enableControls && columns.length >= 3)) && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C626B]">
          <div className="flex items-center gap-2">
            {selectable && selectedKeys && selectedKeys.length > 0 ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#26043A]/20 bg-[#F4EEF8] px-2.5 py-1 text-[#26043A]">
                <span className="font-semibold tabular-nums">
                  {selectedKeys.length} selected
                </span>
                {bulkActions}
                {onSelectionChange && (
                  <button
                    type="button"
                    onClick={() => onSelectionChange([])}
                    className="ml-1 font-medium underline hover:no-underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            ) : (
              <span className="tabular-nums text-[#8C939D]">
                {sortedRows.length} row{sortedRows.length === 1 ? '' : 's'} in view
                {sortState ? ` · Sorted by ${sortState.key} (${sortState.dir})` : ''}
              </span>
            )}
          </div>

          {enableControls && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setDensity((d) => (d === 'comfortable' ? 'compact' : 'comfortable'))
                }
                title="Toggle table row density"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E8E8E4] bg-white px-2 text-[11px] font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315]"
              >
                <SlidersIcon className="h-3 w-3" />
                <span>{density === 'comfortable' ? 'Comfortable' : 'Compact'}</span>
              </button>

              {hideableColumns.length > 1 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setColMenuOpen((v) => !v)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E8E8E4] bg-white px-2 text-[11px] font-medium text-[#5C626B] transition hover:bg-[#F7F7F5] hover:text-[#111315]"
                  >
                    <ColumnsIcon className="h-3 w-3" />
                    <span>Columns</span>
                  </button>
                  {colMenuOpen && (
                    <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-[#E8E8E4] bg-white p-1.5 shadow-lg">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#8C939D]">
                        Visible Columns
                      </p>
                      {hideableColumns.map((col) => {
                        const checked = !hiddenColumns.includes(col.key);
                        const onlyOneLeft =
                          checked &&
                          visibleColumns.filter((c) => c.key !== 'actions').length <= 1;
                        return (
                          <label
                            key={col.key}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#111315] hover:bg-[#F7F7F5]"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={onlyOneLeft}
                              onChange={() => toggleColumnVisibility(col.key)}
                              className="h-3.5 w-3.5 accent-[#26043A]"
                            />
                            <span className="truncate">{col.header}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E8E8E4]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E8E8E4] bg-[#F7F7F5] text-[11px] font-semibold uppercase tracking-wide text-[#5C626B]">
              {selectable && (
                <th className="w-10 px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allSelected}
                    onChange={toggleAllRows}
                    className="h-3.5 w-3.5 accent-[#26043A]"
                  />
                </th>
              )}
              {visibleColumns.map((col) => {
                const isSorted = sortState?.key === col.key;
                const sortable = Boolean(col.sortValue);
                return (
                  <th
                    key={col.key}
                    className={`px-3.5 py-2.5 ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                    } ${col.headerClassName ?? ''}`}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col)}
                        className={`inline-flex items-center gap-1 font-semibold uppercase tracking-wide transition hover:text-[#111315] ${
                          isSorted ? 'text-[#26043A]' : ''
                        }`}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          <span className="text-[10px]">
                            {sortState.dir === 'asc' ? '↑' : '↓'}
                          </span>
                        ) : (
                          <ArrowUpDownIcon className="h-3 w-3 opacity-45" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E8E4] bg-white">
            {sortedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + (selectable ? 1 : 0)}
                  className="py-10 text-center text-xs text-[#8C939D]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sortedRows.map((row) => {
                const key = rowKey(row);
                const checked = selectedKeys?.includes(key) ?? false;
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`transition hover:bg-[#F7F7F5]/80 ${
                      checked ? 'bg-[#F4EEF8]/40' : ''
                    } ${onRowClick ? 'cursor-pointer' : ''}`}
                  >
                    {selectable && (
                      <td
                        className={`${cellPadY} px-3 text-center`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select row ${key}`}
                          checked={checked}
                          onChange={() => toggleSingleRow(key)}
                          className="h-3.5 w-3.5 accent-[#26043A]"
                        />
                      </td>
                    )}
                    {visibleColumns.map((col) => (
                      <td
                        key={col.key}
                        className={`${cellPadY} px-3.5 tabular-nums ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                        } ${col.cellClassName ?? ''}`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {pagination && (
        <TablePaginationFooter
          totalItems={pagination.totalItems}
          page={pagination.page}
          pageSize={pagination.pageSize}
          onPageChange={pagination.onPageChange}
        />
      )}
    </div>
  );
}

export function TableActionButton({
  label,
  onClick,
  tone = 'neutral',
  disabled = false,
  icon,
}: {
  label: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  tone?: 'neutral' | 'primary' | 'success' | 'danger' | 'warning';
  disabled?: boolean;
  icon?: React.ReactNode;
}) {
  const toneCls =
    tone === 'primary'
      ? 'border-[#26043A]/20 bg-[#F4EEF8] text-[#26043A] hover:bg-[#EAE0F3]'
      : tone === 'success'
        ? 'border-emerald-200 bg-emerald-50/80 text-[#15803D] hover:bg-emerald-100/70'
        : tone === 'danger'
          ? 'border-rose-200 bg-rose-50/80 text-[#B91C1C] hover:bg-rose-100/70'
          : tone === 'warning'
            ? 'border-amber-200 bg-amber-50/80 text-[#B45309] hover:bg-amber-100/70'
            : 'border-[#E8E8E4] bg-white text-[#111315] hover:bg-[#F7F7F5]';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${toneCls}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export function TableActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {children}
    </div>
  );
}
