'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, LifeBuoy } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime } from '@/lib/utils';
import type { ContactMessage, ContactStatus } from '@/types/database';

export function SupportTicketsClient({
  tickets,
}: {
  tickets: ContactMessage[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [status, setStatus] = useState<ContactStatus>('open');
  const [saving, setSaving] = useState(false);

  const openTicket = (ticket: ContactMessage) => {
    setSelected(ticket);
    setStatus(ticket.status);
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/support/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        toast({ variant: 'error', title: 'Update failed' });
        return;
      }
      toast({ variant: 'success', title: 'Ticket status updated' });
      setSelected(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<ContactMessage>[] = [
    {
      key: 'subject',
      header: 'Subject',
      sortValue: (t) => t.subject,
      render: (t) => (
        <div>
          <p className="font-semibold text-[#F8FAFC]">{t.subject}</p>
          <p className="text-xs text-[#A1A1AA]">
            {t.name} • {t.email}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (t) => t.status,
      render: (t) => (
        <Badge
          variant={
            t.status === 'resolved'
              ? 'success'
              : t.status === 'in_progress'
                ? 'blue'
                : 'warning'
          }
        >
          {t.status.replace('_', ' ')}
        </Badge>
      ),
    },
    {
      key: 'created',
      header: 'Submitted',
      sortValue: (t) => t.created_at,
      render: (t) => (
        <span className="text-xs text-[#A1A1AA] tabular-nums">
          {formatDateTime(t.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <Button size="sm" variant="secondary" onClick={() => openTicket(t)}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-[#3B82F6]">Player Operations</p>
        <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
          Contact & Support Tickets
        </h1>
      </div>

      <DataTable
        data={tickets}
        columns={columns}
        rowKey={(t) => t.id}
        searchPlaceholder="Search subject, sender name, or email..."
        searchValue={(t) => `${t.subject} ${t.name} ${t.email} ${t.message}`}
        filterLabel="Ticket Status"
        filterOptions={[
          { value: 'open', label: 'Open' },
          { value: 'in_progress', label: 'In Progress' },
          { value: 'resolved', label: 'Resolved' },
        ]}
        filterValue={(t) => t.status}
        emptyIcon={<LifeBuoy className="h-6 w-6" aria-hidden="true" />}
        emptyTitle="No support tickets"
        caption="Support tickets table"
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.subject ?? 'Ticket Details'}
        description={selected ? `${selected.name} (${selected.email})` : undefined}
      >
        {selected && (
          <form onSubmit={handleSaveStatus} className="space-y-5">
            <div className="rounded-xl border border-white/[0.08] bg-[#14141B] p-4 text-sm leading-relaxed text-[#F8FAFC] whitespace-pre-wrap">
              {selected.message}
            </div>

            <Select
              label="Ticket Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </Select>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                Update Status
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
