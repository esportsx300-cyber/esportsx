import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Swords,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { requireUser } from '@/lib/auth/guards';
import { getPlayerDashboardData } from '@/lib/data/player';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  formatDate,
  formatDateTime,
  formatMatchStatusLabel,
  formatRegistrationStatusLabel,
} from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Player Dashboard',
};

async function DashboardOverviewContent() {
  const ctx = await requireUser();
  const data = await getPlayerDashboardData(ctx.userId);
  const displayName = ctx.profile.gamer_tag || ctx.profile.username;

  const upcomingMatches = data.matches.filter(
    (m) => m.status === 'scheduled' || m.status === 'live'
  );
  const pastMatches = data.matches.filter((m) => m.status === 'completed');

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label-tracked text-[#C4B5FD]">Player Command</p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            @{ctx.profile.username} • {ctx.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/tournaments" variant="primary" size="sm">
            Find Tournaments
          </ButtonLink>
          <ButtonLink href="/dashboard/profile" variant="secondary" size="sm">
            Edit Profile
          </ButtonLink>
        </div>
      </div>

      {/* Personal Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Global Rank</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {data.stats.rank ? `#${data.stats.rank}` : 'Unranked'}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Season Points</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#C4B5FD] tabular-nums">
            {data.stats.points.toLocaleString()}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Verified Wins</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#10B981] tabular-nums">
            {data.stats.wins}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Active Teams</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {data.teams.length}
          </p>
        </Card>
      </div>

      {/* Invites Alert */}
      {data.incomingInvites.length > 0 && (
        <Card className="border-[#3B82F6]/35 bg-[#3B82F6]/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#F8FAFC]">
              You have {data.incomingInvites.length} pending team{' '}
              {data.incomingInvites.length === 1 ? 'invitation' : 'invitations'}
            </p>
            <p className="text-xs text-[#93C5FD]">
              Review incoming squad invitations and choose whether to join.
            </p>
          </div>
          <ButtonLink href="/dashboard/teams" variant="primary" size="sm">
            Review Invites
          </ButtonLink>
        </Card>
      )}

      {/* My Tournaments & My Teams */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />
              My Tournaments
            </h2>
            <Link
              href="/tournaments"
              className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              Browse Arena
            </Link>
          </div>

          {data.registrations.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
              title="No tournament registrations"
              description="Enter a solo cup or register your squad to see live registration status and schedules here."
              ctaLabel="Browse Tournaments"
              ctaHref="/tournaments"
              className="py-8"
            />
          ) : (
            <ul className="space-y-3">
              {data.registrations.slice(0, 5).map((reg) => (
                <li
                  key={reg.id}
                  className="rounded-xl border border-white/[0.06] bg-[#14141B] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    {reg.tournament ? (
                      <Link
                        href={`/tournaments/${reg.tournament.slug}`}
                        className="block truncate text-sm font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                      >
                        {reg.tournament.title}
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-[#F8FAFC]">
                        Tournament
                      </span>
                    )}
                    <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
                      {reg.team ? `Team: ${reg.team.name} [${reg.team.tag}]` : 'Solo Entry'} •{' '}
                      {formatDate(reg.tournament?.starts_at)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      reg.status === 'approved'
                        ? 'success'
                        : reg.status === 'rejected'
                          ? 'danger'
                          : reg.status === 'cancelled'
                            ? 'default'
                            : 'warning'
                    }
                  >
                    {formatRegistrationStatusLabel(reg.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Users className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
              My Teams
            </h2>
            <Link
              href="/dashboard/teams"
              className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              Manage Teams
            </Link>
          </div>

          {data.teams.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" aria-hidden="true" />}
              title="No team memberships yet"
              description="Create a squad, invite teammates by username, or accept an incoming team invitation."
              ctaLabel="Open Teams"
              ctaHref="/dashboard/teams"
              className="py-8"
            />
          ) : (
            <ul className="space-y-3">
              {data.teams.map((entry) => (
                <li
                  key={entry.team.id}
                  className="rounded-xl border border-white/[0.06] bg-[#14141B] p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <Link
                      href={`/teams/${entry.team.slug}`}
                      className="text-sm font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                    >
                      {entry.team.name} [{entry.team.tag}]
                    </Link>
                    <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
                      {entry.roster.length} roster{' '}
                      {entry.roster.length === 1 ? 'member' : 'members'} •{' '}
                      {entry.team.primary_game?.name ?? 'Multi-Title'}
                    </p>
                  </div>
                  <Badge
                    variant={
                      entry.membership.role === 'captain' ? 'purple' : 'blue'
                    }
                  >
                    {entry.membership.role.replace('_', '-')}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Matches & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Swords className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
              Upcoming & Past Matches
            </h2>
            <Link
              href="/matches"
              className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              Match Center
            </Link>
          </div>

          {upcomingMatches.length === 0 && pastMatches.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] py-4">
              Your scheduled bracket matches and verified results will appear here once tournament brackets go live.
            </p>
          ) : (
            <ul className="space-y-3">
              {[...upcomingMatches, ...pastMatches].slice(0, 5).map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl border border-white/[0.06] bg-[#14141B] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/matches/${m.id}`}
                      className="block truncate text-sm font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                    >
                      {m.tournament?.title ?? 'Match'} — {m.stage_name}
                    </Link>
                    <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
                      {formatDateTime(m.scheduled_at)}
                      {m.score_a !== null && m.score_b !== null
                        ? ` • Score ${m.score_a} - ${m.score_b}`
                        : ''}
                    </p>
                  </div>
                  <Badge
                    variant={
                      m.status === 'live'
                        ? 'success'
                        : m.status === 'scheduled'
                          ? 'purple'
                          : 'default'
                    }
                  >
                    {formatMatchStatusLabel(m.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
              Recent Notifications
            </h2>
            <Link
              href="/dashboard/notifications"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              All ({data.unreadCount} unread)
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {data.notifications.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] py-4">
              No notifications yet. Registration approvals, invites, and match updates appear here.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.notifications.slice(0, 4).map((n) => (
                <li
                  key={n.id}
                  className={`rounded-xl border p-3.5 ${
                    n.is_read
                      ? 'border-white/[0.06] bg-[#14141B]'
                      : 'border-[#7C3AED]/35 bg-[#14141B]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#F8FAFC]">{n.title}</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">{n.message}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              {data.gameIds.length} linked game{' '}
              {data.gameIds.length === 1 ? 'ID' : 'IDs'}
            </span>
            <Link
              href="/dashboard/profile"
              className="font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              Update Game IDs
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-16 w-80" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        </div>
      }
    >
      <DashboardOverviewContent />
    </Suspense>
  );
}
