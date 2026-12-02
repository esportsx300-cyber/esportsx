'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Input, Select } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
}

export interface DataTableFilterOption {
  value: string;
  label: string;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchPlaceholder = 'Search records...',
  searchValue,
  filterLabel = 'Status',
  filterOptions,
  filterValue,
  emptyTitle = 'No matching records',
  emptyDescription = 'No rows matched your current search or filter criteria.',
  emptyIcon,
  pageSize = 20,
  caption = 'Management table',
}: {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  searchValue: (row: T) => string;
  filterLabel?: string;
  filterOptions?: DataTableFilterOption[];
  filterValue?: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon: ReactNode;
  pageSize?: number;
  caption?: string;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((row) => {
      if (q && !searchValue(row).toLowerCase().includes(q)) {
        return false;
      }
      if (
        statusFilter !== 'all' &&
        filterValue &&
        filterValue(row) !== statusFilter
      ) {
        return false;
      }
      return true;
    });
  }, [data, query, statusFilter, searchValue, filterValue]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    const getVal = col.sortValue;
    return [...filtered].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      const cmp = String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = sorted.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between rounded-xl border border-white/[0.08] bg-[#14141B] p-4">
        <div className="relative flex-1 max-w-md">
          <Input
            label="Search"
            type="search"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <Search
            className="pointer-events-none absolute right-3 top-[38px] h-4 w-4 text-[#71717A]"
            aria-hidden="true"
          />
        </div>

        <div className="flex flex-wrap items-end gap-3">
          {filterOptions && filterOptions.length > 0 && (
            <Select
              label={filterLabel}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              wrapperClassName="w-48"
            >
              <option value="all">All</option>
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          )}
          <span className="pb-2 text-xs text-[#A1A1AA] tabular-nums">
            {sorted.length} {sorted.length === 1 ? 'record' : 'records'}
          </span>
        </div>
      </div>

      {paginated.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-[#1B1B24] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
          <div tabIndex={0} role="region" aria-label={caption} className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <caption className="sr-only">{caption}</caption>
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#14141B]">
                  {columns.map((col) => {
                    const isSorted = sortKey === col.key;
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        className={cn(
                          'label-tracked px-4 py-3.5 text-[#A1A1AA]',
                          col.align === 'right' && 'text-right'
                        )}
                      >
                        {col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className="inline-flex items-center gap-1.5 hover:text-[#F8FAFC]"
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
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
              <tbody className="divide-y divide-white/[0.06]">
                {paginated.map((row) => (
                  <tr
                    key={rowKey(row)}
                    className="transition-colors hover:bg-white/[0.025]"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3.5 text-sm text-[#F8FAFC]',
                          col.align === 'right' && 'text-right'
                        )}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#14141B] px-4 py-3">
              <p className="text-xs text-[#A1A1AA] tabular-nums">
                Page {currentPage} of {totalPages} (20 per page)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
