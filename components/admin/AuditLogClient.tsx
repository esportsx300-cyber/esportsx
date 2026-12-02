'use client';

import { History } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/utils';
import type { AdminAuditLog } from '@/types/database';

export function AuditLogClient({ logs }: { logs: AdminAuditLog[] }) {
  const columns: DataTableColumn<AdminAuditLog>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortValue: (l) => l.created_at,
      render: (l) => (
        <span className="text-xs text-[#A1A1AA] tabular-nums whitespace-nowrap">
          {formatDateTime(l.created_at)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Administrator',
      sortValue: (l) => l.actor?.username ?? l.actor_id,
      render: (l) => (
        <div>
          <p className="font-medium text-[#F8FAFC]">
            @{l.actor?.username ?? l.actor_id.slice(0, 8)}
          </p>
          <p className="text-xs text-[#A1A1AA] uppercase">{l.actor_role}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      sortValue: (l) => l.action,
      render: (l) => <Badge variant="purple">{l.action}</Badge>,
    },
    {
      key: 'entity',
      header: 'Target Record',
      sortValue: (l) => l.entity_type,
      render: (l) => (
        <div>
          <p className="text-xs font-semibold text-[#F8FAFC]">{l.entity_type}</p>
          {l.entity_id && (
            <p className="font-mono text-[11px] text-[#A1A1AA]">{l.entity_id}</p>
          )}
        </div>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      render: (l) => (
        <code className="block max-w-xs truncate rounded bg-[#14141B] px-2 py-1 text-[11px] text-[#A1A1AA]">
          {JSON.stringify(l.details)}
        </code>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-[#3B82F6]">Immutable Governance Trail</p>
        <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
          Admin Activity Audit Log
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Append-only record of moderation, tournament lifecycle, match result overrides, and administrative edits.
        </p>
      </div>

      <DataTable
        data={logs}
        columns={columns}
        rowKey={(l) => l.id}
        searchPlaceholder="Search action, entity, or admin username..."
        searchValue={(l) =>
          `${l.action} ${l.entity_type} ${l.entity_id ?? ''} ${l.actor?.username ?? ''} ${JSON.stringify(l.details)}`
        }
        filterLabel="Entity Type"
        filterOptions={[
          { value: 'profile', label: 'Profile' },
          { value: 'tournament', label: 'Tournament' },
          { value: 'tournament_registration', label: 'Registration' },
          { value: 'match', label: 'Match' },
          { value: 'game', label: 'Game' },
          { value: 'news_post', label: 'News' },
          { value: 'contact_message', label: 'Support' },
        ]}
        filterValue={(l) => l.entity_type}
        emptyIcon={<History className="h-6 w-6" aria-hidden="true" />}
        emptyTitle="No audit events logged yet"
        caption="Admin audit trail"
      />
    </div>
  );
}
