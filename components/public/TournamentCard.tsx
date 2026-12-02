import Link from 'next/link';
import { ArrowRight, Calendar, Clock, Trophy, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  formatCountdown,
  formatDate,
  formatFormatLabel,
  formatTournamentStatusLabel,
  getFallbackGameCover,
} from '@/lib/utils';
import type { Tournament } from '@/types/database';

function getStatusVariant(status: Tournament['status'], isFull: boolean): BadgeVariant {
  if (status === 'live') return 'success';
  if (status === 'published' && isFull) return 'warning';
  if (status === 'published') return 'purple';
  if (status === 'completed') return 'default';
  if (status === 'cancelled') return 'danger';
  return 'default';
}

export function TournamentCard({
  tournament,
  preloadImage = false,
}: {
  tournament: Tournament;
  preloadImage?: boolean;
}) {
  const filled = tournament.filled_slots ?? 0;
  const isFull = filled >= tournament.max_slots;
  const statusLabel =
    tournament.status === 'published' && isFull
      ? 'Full'
      : formatTournamentStatusLabel(tournament.status);
  const slotPercent = Math.min(100, Math.round((filled / tournament.max_slots) * 100));
  const fallbackCover = getFallbackGameCover(tournament.game?.slug);
  const imageSrc = tournament.banner_url || tournament.game?.cover_url || fallbackCover;
  const gameThumbSrc =
    tournament.game?.icon_url || tournament.game?.cover_url || fallbackCover;

  return (
    <Card interactive padding="none" className="group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.08] bg-[#14141B]">
        <SafeImage
          src={imageSrc}
          fallbackSrc={fallbackCover}
          alt={tournament.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          preload={preloadImage}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090D]/95 via-[#09090D]/25 to-transparent"
        />
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <Badge variant={getStatusVariant(tournament.status, isFull)} className="backdrop-blur-md">
            {tournament.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" aria-hidden="true" />
                Live Now
              </span>
            ) : (
              statusLabel
            )}
          </Badge>
          {tournament.is_featured && (
            <Badge variant="blue" className="backdrop-blur-md">
              Featured
            </Badge>
          )}
        </div>

        {tournament.game && (
          <div className="absolute bottom-3 left-3">
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#09090D]/85 pr-2.5 pl-1 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#F8FAFC] backdrop-blur-md">
              <span className="relative h-5 w-8 overflow-hidden rounded border border-white/15 bg-[#14141B]">
                <SafeImage
                  src={gameThumbSrc}
                  fallbackSrc={fallbackCover}
                  alt={tournament.game.name}
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              </span>
              <GameSymbol slug={tournament.game.slug} className="h-3.5 w-3.5" />
              <span>{tournament.game.name}</span>
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA]">
          <span>{formatFormatLabel(tournament.format)}</span>
          <span className="tabular-nums inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
            {tournament.team_size === 1 ? 'Solo (1v1)' : `${tournament.team_size}v${tournament.team_size}`}
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-lg font-semibold text-[#F8FAFC] line-clamp-2">
          <Link
            href={`/tournaments/${tournament.slug}`}
            className="hover:text-[#C4B5FD] focus-visible:outline-none"
          >
            {tournament.title}
          </Link>
        </h3>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-1.5 tabular-nums min-w-0">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
            <span className="truncate">{formatDate(tournament.starts_at)}</span>
          </div>
          <div className="flex items-center gap-1.5 tabular-nums justify-end min-w-0">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
            <span className="truncate">Reg: {formatCountdown(tournament.registration_deadline)}</span>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#A1A1AA]">Registered Slots</span>
            <span className="font-semibold text-[#F8FAFC]">
              {filled} / {tournament.max_slots}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#14141B]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] transition-all duration-300"
              style={{ width: `${slotPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-auto pt-5 border-t border-white/[0.06] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#F8FAFC] tabular-nums">
            <Trophy className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <span>{tournament.prize_pool}</span>
          </div>
          <Link
            href={`/tournaments/${tournament.slug}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#14141B] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] transition-colors group-hover:border-[#7C3AED]/60 group-hover:bg-[#7C3AED]/15"
          >
            <span>Enter Arena</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
