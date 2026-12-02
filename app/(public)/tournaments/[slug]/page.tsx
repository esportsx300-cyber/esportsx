import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calendar, ChevronRight, Clock, Trophy, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import {
  TournamentDetailClient,
  type EligibleTeamOption,
} from '@/components/public/TournamentDetailClient';
import {
  getApprovedParticipants,
  getTournamentBySlug,
  getTournamentMatches,
  getTournamentStandings,
} from '@/lib/data/public';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  formatCountdown,
  formatDateTime,
  formatFormatLabel,
  formatTournamentStatusLabel,
  getFallbackGameCover,
  isPastTimestamp,
} from '@/lib/utils';
import type { Team, TournamentRegistration } from '@/types/database';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tournament = await getTournamentBySlug(slug);
  if (!tournament) {
    return { title: 'Tournament Not Found' };
  }
  return {
    title: tournament.title,
    description: tournament.description.slice(0, 155),
  };
}

async function TournamentDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tournament = await getTournamentBySlug(slug);
  if (!tournament) notFound();

  const [participants, matches, standings, serverSupabase] = await Promise.all([
    getApprovedParticipants(tournament.id),
    getTournamentMatches(tournament.id),
    getTournamentStandings(tournament.id),
    createServerSupabaseClient(),
  ]);

  let isAuthenticated = false;
  let userRegistration: TournamentRegistration | null = null;
  const eligibleTeams: EligibleTeamOption[] = [];

  if (serverSupabase) {
    const {
      data: { user },
    } = await serverSupabase.auth.getUser();
    if (user) {
      isAuthenticated = true;

      const [{ data: myRegs }, { data: memberships }] = await Promise.all([
        serverSupabase
          .from('tournament_registrations')
          .select('*, team:teams(id, name, slug, tag, logo_url)')
          .eq('tournament_id', tournament.id)
          .order('created_at', { ascending: false }),
        serverSupabase
          .from('team_members')
          .select('role, team:teams(*)')
          .eq('user_id', user.id),
      ]);

      const activeReg = ((myRegs ?? []) as unknown as TournamentRegistration[]).find(
        (r) => r.status !== 'cancelled'
      );
      userRegistration = activeReg ?? null;

      for (const m of (memberships ?? []) as unknown as Array<{
        role: string;
        team: Team | null;
      }>) {
        if (!m.team) continue;
        const isLeader = m.role === 'captain' || m.role === 'co_captain';
        if (!isLeader) continue;
        const { count } = await serverSupabase
          .from('team_members')
          .select('id', { count: 'exact', head: true })
          .eq('team_id', m.team.id);

        const memberCount = count ?? 0;
        if (memberCount >= tournament.team_size) {
          eligibleTeams.push({
            team: m.team,
            memberCount,
            isLeader,
          });
        }
      }
    }
  }

  const filled = tournament.filled_slots ?? 0;
  const deadlinePassed = isPastTimestamp(tournament.registration_deadline);
  const slotPercent = Math.min(100, Math.round((filled / tournament.max_slots) * 100));
  const fallback = getFallbackGameCover(tournament.game?.slug);

  return (
    <div className="esx-container py-10 md:py-14 space-y-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[#A1A1AA]">
        <Link href="/" className="hover:text-[#F8FAFC]">
          Home
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <Link href="/tournaments" className="hover:text-[#F8FAFC]">
          Tournaments
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <span className="truncate text-[#F8FAFC]">{tournament.title}</span>
      </nav>

      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1B1B24] shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        <div className="relative aspect-[21/9] min-h-[200px] w-full bg-[#14141B]">
          <SafeImage
            src={tournament.banner_url || tournament.game?.cover_url || fallback}
            fallbackSrc={fallback}
            alt={tournament.title}
            fill
            preload
            sizes="(max-width: 1440px) 100vw, 1440px"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1B1B24] via-[#09090D]/55 to-transparent"
          />
        </div>

        <div className="p-6 md:p-8 -mt-12 relative">
          <div className="flex flex-wrap items-center gap-2.5">
            {tournament.game && (
              <Link href={`/games/${tournament.game.slug}`}>
                <Badge variant="purple" className="gap-2 pl-1.5">
                  <span className="relative h-4 w-7 overflow-hidden rounded border border-white/20 bg-[#09090D]">
                    <SafeImage
                      src={tournament.game.cover_url || fallback}
                      fallbackSrc={fallback}
                      alt={tournament.game.name}
                      fill
                      sizes="28px"
                      className="object-cover"
                    />
                  </span>
                  <GameSymbol slug={tournament.game.slug} className="h-3.5 w-3.5" />
                  <span>{tournament.game.name}</span>
                </Badge>
              </Link>
            )}
            <Badge
              variant={
                tournament.status === 'live'
                  ? 'success'
                  : tournament.status === 'published'
                    ? 'blue'
                    : 'default'
              }
            >
              {formatTournamentStatusLabel(tournament.status)}
            </Badge>
            <Badge variant="default">{formatFormatLabel(tournament.format)}</Badge>
          </div>

          <h1 className="mt-4 font-display text-2xl sm:text-3xl md:text-4xl font-bold text-[#F8FAFC]">
            {tournament.title}
          </h1>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 rounded-xl border border-white/[0.06] bg-[#14141B] p-4">
            <div>
              <span className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                Prize Pool
              </span>
              <p className="mt-1 font-display text-lg font-bold text-[#F8FAFC] tabular-nums">
                {tournament.prize_pool}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
                Team Size
              </span>
              <p className="mt-1 font-display text-lg font-bold text-[#F8FAFC] tabular-nums">
                {tournament.team_size === 1
                  ? '1v1 Solo'
                  : `${tournament.team_size}v${tournament.team_size}`}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#3B82F6]" aria-hidden="true" />
                Starts At
              </span>
              <p className="mt-1 text-sm font-semibold text-[#F8FAFC] tabular-nums">
                {formatDateTime(tournament.starts_at)}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                Reg Closes
              </span>
              <p className="mt-1 text-sm font-semibold text-[#F8FAFC] tabular-nums">
                {formatCountdown(tournament.registration_deadline)}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#A1A1AA]">Tournament Capacity</span>
              <span className="font-semibold text-[#F8FAFC]">
                {filled} / {tournament.max_slots} slots filled ({slotPercent}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#14141B]">
              <div
                className="h-full rounded-full bg-[#7C3AED]"
                style={{ width: `${slotPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <TournamentDetailClient
        tournament={tournament}
        participants={participants}
        matches={matches}
        standings={standings}
        userRegistration={userRegistration}
        eligibleTeams={eligibleTeams}
        isAuthenticated={isAuthenticated}
        deadlinePassed={deadlinePassed}
      />
    </div>
  );
}

export default function TournamentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <TournamentDetailContent params={params} />
    </Suspense>
  );
}
