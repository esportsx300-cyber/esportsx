import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calendar, ChevronRight, ShieldCheck, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { getMatchById } from '@/lib/data/public';
import { formatDateTime, formatMatchStatusLabel, getFallbackGameCover } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const match = await getMatchById(id);
  if (!match) return { title: 'Match Not Found' };
  const a = match.participant_a?.display_name ?? 'TBD';
  const b = match.participant_b?.display_name ?? 'TBD';
  return {
    title: `${a} vs ${b} — Match Center`,
    description: `${match.stage_name} match details and official result.`,
  };
}

async function MatchDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const match = await getMatchById(id);
  if (!match) notFound();

  const aName = match.participant_a?.display_name ?? 'TBD';
  const bName = match.participant_b?.display_name ?? 'TBD';
  const aWon = match.winner_reg_id && match.winner_reg_id === match.participant_a_reg_id;
  const bWon = match.winner_reg_id && match.winner_reg_id === match.participant_b_reg_id;

  const participantLink = (p: typeof match.participant_a) => {
    if (!p) return null;
    if (p.team_slug) return `/teams/${p.team_slug}`;
    if (p.username) return `/players/${p.username}`;
    return null;
  };

  const linkA = participantLink(match.participant_a);
  const linkB = participantLink(match.participant_b);

  return (
    <div className="esx-container py-10 md:py-14 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[#A1A1AA]">
        <Link href="/" className="hover:text-[#F8FAFC]">
          Home
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <Link href="/matches" className="hover:text-[#F8FAFC]">
          Match Center
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <span className="truncate text-[#F8FAFC]">
          {aName} vs {bName}
        </span>
      </nav>

      <Card padding="lg" className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {match.game && (
              <Link href={`/games/${match.game.slug}`}>
                <Badge variant="purple" className="gap-2 pl-1.5">
                  <span className="relative h-4 w-7 overflow-hidden rounded border border-white/20 bg-[#09090D]">
                    <SafeImage
                      src={match.game.cover_url || getFallbackGameCover(match.game.slug)}
                      fallbackSrc={getFallbackGameCover(match.game.slug)}
                      alt={match.game.name}
                      fill
                      sizes="28px"
                      className="object-cover"
                    />
                  </span>
                  <GameSymbol slug={match.game.slug} className="h-3.5 w-3.5" />
                  <span>{match.game.name}</span>
                </Badge>
              </Link>
            )}
            <Badge variant="blue">{match.stage_name}</Badge>
            <Badge
              variant={
                match.status === 'live'
                  ? 'success'
                  : match.status === 'cancelled'
                    ? 'danger'
                    : 'default'
              }
            >
              {formatMatchStatusLabel(match.status)}
            </Badge>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] tabular-nums">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            {formatDateTime(match.scheduled_at)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr] items-center rounded-2xl border border-white/[0.08] bg-[#14141B] p-6 md:p-8">
          <div className="text-center md:text-right space-y-2">
            {aWon && (
              <Badge variant="success" className="mb-1">
                Winner
              </Badge>
            )}
            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
              {linkA ? (
                <Link href={linkA} className="hover:text-[#C4B5FD]">
                  {aName}
                </Link>
              ) : (
                aName
              )}
            </h1>
            {match.participant_a?.tag && (
              <p className="text-xs text-[#A1A1AA]">[{match.participant_a.tag}]</p>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 px-6 py-3 rounded-xl border border-white/[0.08] bg-[#1B1B24]">
            <span className="font-display text-3xl md:text-4xl font-bold tabular-nums text-[#F8FAFC]">
              {match.score_a ?? '—'}
            </span>
            <span className="text-sm font-semibold uppercase tracking-[0.08em] text-[#A1A1AA]">
              VS
            </span>
            <span className="font-display text-3xl md:text-4xl font-bold tabular-nums text-[#F8FAFC]">
              {match.score_b ?? '—'}
            </span>
          </div>

          <div className="text-center md:text-left space-y-2">
            {bWon && (
              <Badge variant="success" className="mb-1">
                Winner
              </Badge>
            )}
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
              {linkB ? (
                <Link href={linkB} className="hover:text-[#C4B5FD]">
                  {bName}
                </Link>
              ) : (
                bName
              )}
            </h2>
            {match.participant_b?.tag && (
              <p className="text-xs text-[#A1A1AA]">[{match.participant_b.tag}]</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/[0.06] bg-[#14141B] p-5">
            <p className="label-tracked text-[#A1A1AA] flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
              Tournament
            </p>
            {match.tournament ? (
              <Link
                href={`/tournaments/${match.tournament.slug}`}
                className="mt-2 inline-block font-display text-lg font-semibold text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                {match.tournament.title}
              </Link>
            ) : (
              <p className="mt-2 text-sm text-[#A1A1AA]">Tournament details unavailable</p>
            )}
            <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
              Round {match.round_number} • Match #{match.match_number}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-[#14141B] p-5">
            <p className="label-tracked text-[#A1A1AA] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              Official Match Record
            </p>
            <p className="mt-2 text-sm text-[#F8FAFC]">
              {match.result_notes ||
                (match.status === 'completed'
                  ? 'Official score verified and logged to tournament standings and leaderboards.'
                  : 'Match awaiting official result verification.')}
            </p>
            {match.completed_at && (
              <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
                Completed: {formatDateTime(match.completed_at)}
              </p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <MatchDetailContent params={params} />
    </Suspense>
  );
}
