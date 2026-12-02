import Link from 'next/link';
import { Calendar, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { formatDateTime, formatMatchStatusLabel, getFallbackGameCover } from '@/lib/utils';
import type { Match } from '@/types/database';

function getMatchStatusVariant(status: Match['status']): BadgeVariant {
  switch (status) {
    case 'live':
      return 'success';
    case 'scheduled':
      return 'purple';
    case 'completed':
      return 'default';
    case 'cancelled':
      return 'danger';
  }
}

export function MatchCard({ match }: { match: Match }) {
  const nameA = match.participant_a?.display_name ?? 'TBD';
  const nameB = match.participant_b?.display_name ?? 'TBD';
  const winnerA = match.winner_reg_id && match.winner_reg_id === match.participant_a_reg_id;
  const winnerB = match.winner_reg_id && match.winner_reg_id === match.participant_b_reg_id;
  const fallbackCover = getFallbackGameCover(match.game?.slug);
  const gameThumb = match.game?.cover_url || fallbackCover;

  return (
    <Card interactive padding="md" className="flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {match.game && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#14141B] pr-2.5 pl-1 py-0.5 text-xs font-semibold text-[#93C5FD]">
              <span className="relative h-5 w-8 shrink-0 overflow-hidden rounded border border-white/15 bg-[#09090D]">
                <SafeImage
                  src={gameThumb}
                  fallbackSrc={fallbackCover}
                  alt={match.game.name}
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              </span>
              <GameSymbol slug={match.game.slug} className="h-3.5 w-3.5" />
              <span>{match.game.short_code}</span>
            </span>
          )}
          <span className="truncate text-xs font-medium text-[#A1A1AA]">
            {match.stage_name}
          </span>
        </div>

        <Badge variant={getMatchStatusVariant(match.status)}>
          {match.status === 'live' ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" aria-hidden="true" />
              Live
            </span>
          ) : (
            formatMatchStatusLabel(match.status)
          )}
        </Badge>
      </div>

      <div className="rounded-xl border border-white/[0.06] bg-[#14141B] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {winnerA && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]" aria-label="Winner" />
            )}
            <span
              className={`text-sm font-semibold truncate ${
                winnerA ? 'text-[#10B981]' : 'text-[#F8FAFC]'
              }`}
            >
              {nameA}
            </span>
          </div>
          <span className="font-display text-lg font-bold tabular-nums text-[#F8FAFC]">
            {match.score_a ?? '—'}
          </span>
        </div>
        <div className="h-px bg-white/[0.06]" />
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {winnerB && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]" aria-label="Winner" />
            )}
            <span
              className={`text-sm font-semibold truncate ${
                winnerB ? 'text-[#10B981]' : 'text-[#F8FAFC]'
              }`}
            >
              {nameB}
            </span>
          </div>
          <span className="font-display text-lg font-bold tabular-nums text-[#F8FAFC]">
            {match.score_b ?? '—'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#A1A1AA]">
        <div className="min-w-0 flex-1">
          {match.tournament && (
            <Link
              href={`/tournaments/${match.tournament.slug}`}
              className="block truncate font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              {match.tournament.title}
            </Link>
          )}
          <span className="mt-0.5 inline-flex items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {formatDateTime(match.scheduled_at)}
          </span>
        </div>

        <Link
          href={`/matches/${match.id}`}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-[#14141B] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#7C3AED]/60 hover:bg-[#7C3AED]/15"
        >
          Match Center
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
