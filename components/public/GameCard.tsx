import Link from 'next/link';
import { ArrowUpRight, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { formatFormatLabel, getFallbackGameCover } from '@/lib/utils';
import type { Game } from '@/types/database';

export function GameCard({
  game,
  preloadImage = false,
}: {
  game: Game;
  preloadImage?: boolean;
}) {
  const fallback = getFallbackGameCover(game.slug);

  return (
    <Card interactive padding="none" className="group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.08] bg-[#14141B]">
        <SafeImage
          src={game.cover_url || fallback}
          fallbackSrc={fallback}
          alt={game.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          preload={preloadImage}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090D]/90 via-[#09090D]/20 to-transparent"
        />
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <Badge variant="purple" className="backdrop-blur-md">
            {game.genre}
          </Badge>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#09090D]/80 px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] text-[#F8FAFC] backdrop-blur-md">
            <GameSymbol slug={game.slug} className="h-3.5 w-3.5" />
            {game.short_code}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-[#F8FAFC]">
            <Link
              href={`/games/${game.slug}`}
              className="inline-flex items-center gap-2 hover:text-[#C4B5FD]"
            >
              <GameSymbol slug={game.slug} className="h-5 w-5" />
              <span>{game.name}</span>
            </Link>
          </h3>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/[0.06] bg-[#14141B] px-2 py-1 text-xs text-[#A1A1AA] tabular-nums">
            <Users className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
            {game.default_team_size}P
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA] line-clamp-2">
          {game.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {game.supported_formats.slice(0, 3).map((fmt) => (
            <span
              key={fmt}
              className="rounded border border-white/[0.08] bg-[#14141B] px-2 py-0.5 text-[11px] text-[#A1A1AA]"
            >
              {formatFormatLabel(fmt)}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          <Link
            href={`/games/${game.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
          >
            <span>Explore {game.short_code} Arena</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href={`/tournaments?game=${game.slug}`}
            className="text-xs font-medium text-[#93C5FD] hover:text-[#F8FAFC]"
          >
            Events
          </Link>
        </div>
      </div>
    </Card>
  );
}
