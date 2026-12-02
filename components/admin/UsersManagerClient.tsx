'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, ShieldAlert, Users } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { formatDate } from '@/lib/utils';
import type { AccountStatus, Profile, UserRole } from '@/types/database';

type UserRow = Profile & { team_count?: number };

export function UsersManagerClient({
  users,
  currentAdminId,
}: {
  users: UserRow[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [inspectUser, setInspectUser] = useState<UserRow | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('player');
  const [editStatus, setEditStatus] = useState<AccountStatus>('active');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const openInspect = (user: UserRow) => {
    setInspectUser(user);
    setEditRole(user.role);
    setEditStatus(user.account_status);
  };

  const applyModeration = async () => {
    if (!inspectUser) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${inspectUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: editRole,
          account_status: editStatus,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Moderation update rejected',
          description: json.error || 'Could not update user.',
        });
        setConfirmOpen(false);
        return;
      }

      toast({
        variant: 'success',
        title: 'User Updated',
        description: `@${inspectUser.username} updated and logged to audit trail.`,
      });
      setConfirmOpen(false);
      setInspectUser(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectUser) return;
    const isHighImpact =
      editStatus !== inspectUser.account_status || editRole !== inspectUser.role;
    if (isHighImpact) {
      setConfirmOpen(true);
    } else {
      setInspectUser(null);
    }
  };

  const columns: DataTableColumn<UserRow>[] = [
    {
      key: 'username',
      header: 'Competitor',
      sortValue: (u) => u.username,
      render: (u) => (
        <div>
          <p className="font-semibold text-[#F8FAFC]">
            {u.gamer_tag || u.username}
          </p>
          <p className="text-xs text-[#A1A1AA]">
            @{u.username} • {u.email}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortValue: (u) => u.role,
      render: (u) => (
        <Badge
          variant={
            u.role === 'admin'
              ? 'blue'
              : u.role === 'organizer' || u.role === 'moderator'
                ? 'purple'
                : 'default'
          }
        >
          {u.role}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (u) => u.account_status,
      render: (u) => (
        <Badge
          variant={
            u.account_status === 'active'
              ? 'success'
              : u.account_status === 'suspended'
                ? 'warning'
                : 'danger'
          }
        >
          {u.account_status}
        </Badge>
      ),
    },
    {
      key: 'teams',
      header: 'Teams',
      align: 'right',
      sortValue: (u) => u.team_count ?? 0,
      render: (u) => <span className="tabular-nums">{u.team_count ?? 0}</span>,
    },
    {
      key: 'joined',
      header: 'Joined',
      sortValue: (u) => u.created_at,
      render: (u) => (
        <span className="text-xs text-[#A1A1AA] tabular-nums">
          {formatDate(u.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <Button size="sm" variant="secondary" onClick={() => openInspect(u)}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Manage
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-[#3B82F6]">Account Governance</p>
        <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
          Users & Moderation
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Inspect profiles, assign staff roles, and enforce account status policies. Every change is logged immutably.
        </p>
      </div>

      <DataTable
        data={users}
        columns={columns}
        rowKey={(u) => u.id}
        searchPlaceholder="Search username, gamer tag, or email..."
        searchValue={(u) => `${u.username} ${u.gamer_tag ?? ''} ${u.email}`}
        filterLabel="Account Status"
        filterOptions={[
          { value: 'active', label: 'Active' },
          { value: 'suspended', label: 'Suspended' },
          { value: 'banned', label: 'Banned' },
        ]}
        filterValue={(u) => u.account_status}
        emptyIcon={<Users className="h-6 w-6" aria-hidden="true" />}
        emptyTitle="No users found"
        caption="Registered users moderation table"
      />

      <Modal
        open={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        title={inspectUser ? `Manage @${inspectUser.username}` : 'Manage User'}
        description={inspectUser?.email}
      >
        {inspectUser && (
          <form onSubmit={handleSaveClick} className="space-y-5">
            <div className="rounded-xl border border-white/[0.06] bg-[#14141B] p-4 text-xs space-y-1.5">
              <p className="text-[#A1A1AA]">
                Gamer Tag:{' '}
                <span className="text-[#F8FAFC] font-medium">
                  {inspectUser.gamer_tag || '—'}
                </span>
              </p>
              <p className="text-[#A1A1AA]">
                Team Memberships:{' '}
                <span className="text-[#F8FAFC] font-medium tabular-nums">
                  {inspectUser.team_count ?? 0}
                </span>
              </p>
              <Link
                href={`/players/${inspectUser.username}`}
                target="_blank"
                className="inline-block pt-1 font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                Open Public Profile →
              </Link>
            </div>

            {inspectUser.id === currentAdminId && (
              <div className="rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 p-3 text-xs text-[#93C5FD] flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Self-demotion and self-suspension are blocked by server policy.</span>
              </div>
            )}

            <Select
              label="Assigned Role"
              value={editRole}
              disabled={inspectUser.id === currentAdminId}
              onChange={(e) => setEditRole(e.target.value as UserRole)}
            >
              <option value="player">Player</option>
              <option value="organizer">Organizer</option>
              <option value="moderator">Moderator</option>
              <option value="admin">Admin</option>
            </Select>

            <Select
              label="Account Status"
              value={editStatus}
              disabled={inspectUser.id === currentAdminId}
              onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
            >
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="banned">Banned</option>
            </Select>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setInspectUser(null)}
              >
                Close
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={inspectUser.id === currentAdminId}
              >
                Review & Save
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={applyModeration}
        title="Confirm User Moderation Change?"
        description={`You are updating @${inspectUser?.username ?? ''} to role "${editRole}" and status "${editStatus}". This action is immediately enforced and logged in Admin Audit Logs.`}
        confirmLabel="Apply Moderation"
        destructive={editStatus !== 'active'}
        loading={saving}
      />
    </div>
  );
}
