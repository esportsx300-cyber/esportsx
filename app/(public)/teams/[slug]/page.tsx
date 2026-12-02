import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shield, Trophy, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { getPublicTeamData } from '@/lib/data/public';
import { formatDate } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicTeamData(slug);
  if (!data) return { title: 'Team Not Found' };
  return {
    title: `${data.team.name} [${data.team.tag}]`,
    description:
      data.team.description || `Official roster and competitive record for ${data.team.name}.`,
  };
}

async function TeamProfileContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicTeamData(slug);
  if (!data) notFound();

  const { team, roster, stats, registrations } = data;

  return (
    <div className="esx-container py-10 md:py-14 space-y-8">
      <Card padding="lg" className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-5">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#14141B] flex items-center justify-center">
            {team.logo_url ? (
              <SafeImage
                src={team.logo_url}
                fallbackSrc="/brand/esportx-mark.svg"
                alt={`${team.name} logo`}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <span className="font-display text-xl font-bold text-[#C4B5FD]">
                {team.tag}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
                {team.name}
              </h1>
              <Badge variant="purple">[{team.tag}]</Badge>
              {team.primary_game && (
                <Link href={`/games/${team.primary_game.slug}`}>
                  <Badge variant="blue" className="gap-1.5">
                    <GameSymbol slug={team.primary_game.slug} className="h-3.5 w-3.5" />
                    {team.primary_game.name}
                  </Badge>
                </Link>
              )}
            </div>
            {team.description && (
              <p className="max-w-2xl text-sm leading-relaxed text-[#A1A1AA]">
                {team.description}
              </p>
            )}
            <p className="text-xs text-[#71717A] tabular-nums">
              Founded {formatDate(team.created_at)} • Captain:{' '}
              {team.captain ? (
                <Link
                  href={`/players/${team.captain.username}`}
                  className="text-[#C4B5FD] hover:text-[#F8FAFC]"
                >
                  {team.captain.gamer_tag || team.captain.username}
                </Link>
              ) : (
                'Verified Captain'
              )}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Team Rank</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {stats.rank ? `#${stats.rank}` : 'Unranked'}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Total Points</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#C4B5FD] tabular-nums">
            {stats.points.toLocaleString()}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Match Wins</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#10B981] tabular-nums">
            {stats.wins}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-[#A1A1AA]">Active Roster</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {roster.length}
          </p>
        </Card>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
          <Users className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />
          Official Roster
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roster.map((member) => (
            <Card key={member.id} padding="md" className="flex items-center justify-between gap-3">
              <div>
                <Link
                  href={`/players/${member.profile?.username ?? ''}`}
                  className="font-display text-base font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                >
                  {member.profile?.gamer_tag || member.profile?.username || 'Player'}
                </Link>
                <p className="text-xs text-[#A1A1AA]">
                  @{member.profile?.username ?? 'unknown'}
                </p>
              </div>
              <Badge
                variant={
                  member.role === 'captain'
                    ? 'purple'
                    : member.role === 'co_captain'
                      ? 'blue'
                      : 'default'
                }
              >
                {member.role.replace('_', '-')}
              </Badge>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
          Tournament History
        </h2>
        {registrations.length === 0 ? (
          <EmptyState
            icon={<Shield className="h-6 w-6" aria-hidden="true" />}
            title="No tournament appearances yet"
            description="Approved tournament entries and placements will display here once the squad competes."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {registrations.map((reg) =>
              reg.tournament ? (
                <Card key={reg.id} interactive>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="purple">
                      {reg.tournament.game?.short_code ?? 'ESX'}
                    </Badge>
                    <span className="text-xs text-[#A1A1AA] tabular-nums">
                      {formatDate(reg.tournament.starts_at)}
                    </span>
                  </div>
                  <Link
                    href={`/tournaments/${reg.tournament.slug}`}
                    className="mt-2.5 block font-display text-base font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                  >
                    {reg.tournament.title}
                  </Link>
                </Card>
              ) : null
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function TeamProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <TeamProfileContent params={params} />
    </Suspense>
  );
}
