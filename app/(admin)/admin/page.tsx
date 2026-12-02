import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ClipboardList,
  LifeBuoy,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { requireStaff } from '@/lib/auth/guards';
import { getAdminOverviewStats } from '@/lib/data/admin';
import { StatCard } from '@/components/admin/StatCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDateTime } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Admin Overview',
};

async function AdminOverviewContent() {
  const ctx = await requireStaff(['admin', 'organizer', 'moderator']);
  const stats = await getAdminOverviewStats();

  return (
    <div className="space-y-8">
      <div>
        <p className="label-tracked text-[#3B82F6]">Executive Overview</p>
        <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
          Platform Operations
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Live telemetry, pending moderation queues, and immutable audit stream.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered Players"
          value={stats.usersCount}
          subtext={`${stats.teamsCount} active teams`}
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          accent="purple"
        />
        <StatCard
          label="Tournaments"
          value={stats.tournamentsCount}
          subtext={`${stats.liveTournaments} live • ${stats.upcomingTournaments} open`}
          icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
          accent="blue"
        />
        <StatCard
          label="Total Matches"
          value={stats.matchesCount}
          subtext="Tracked across all brackets"
          icon={<Swords className="h-5 w-5" aria-hidden="true" />}
          accent="success"
        />
        <StatCard
          label="Action Queues"
          value={stats.pendingRegistrations + stats.openTickets}
          subtext={`${stats.pendingRegistrations} approvals • ${stats.openTickets} tickets`}
          icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
          accent="warning"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              Pending Registration Approvals
            </h2>
            <Link
              href="/admin/tournaments"
              className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              Manage Tournaments
            </Link>
          </div>
          {stats.pendingRegRows.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] py-4">
              No pending tournament registrations waiting for approval.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {stats.pendingRegRows.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#14141B] p-3.5"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/admin/tournaments/${r.tournament_id}`}
                      className="block truncate text-sm font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                    >
                      {r.team?.name ?? r.profile?.gamer_tag ?? r.profile?.username ?? 'Entry'}
                    </Link>
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {r.tournament?.title ?? 'Tournament'}
                    </p>
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
              Open Support Tickets
            </h2>
            {ctx.profile.role === 'admin' && (
              <Link
                href="/admin/support"
                className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                Review All
              </Link>
            )}
          </div>
          {stats.openTicketRows.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] py-4">
              No open support tickets in the queue.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {stats.openTicketRows.map((ticket) => (
                <li
                  key={ticket.id}
                  className="rounded-xl border border-white/[0.06] bg-[#14141B] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                      {ticket.subject}
                    </p>
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {ticket.name} • {ticket.email}
                    </p>
                  </div>
                  <Badge variant="warning">Open</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {ctx.profile.role === 'admin' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              Recent Administrative Activity
            </h2>
            <Link
              href="/admin/audit"
              className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              Full Audit Trail
            </Link>
          </div>
          {stats.recentAudit.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] py-4">
              No administrative actions recorded yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {stats.recentAudit.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#14141B] px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="purple">{log.action}</Badge>
                    <span className="font-medium text-[#F8FAFC]">
                      @{log.actor?.username ?? 'staff'}
                    </span>
                    <span className="text-[#A1A1AA]">
                      on {log.entity_type}
                    </span>
                  </div>
                  <span className="text-[#71717A] tabular-nums">
                    {formatDateTime(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-72" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
