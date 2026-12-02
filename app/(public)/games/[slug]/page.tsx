import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Trophy, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { TournamentCard } from '@/components/public/TournamentCard';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { SafeMarkdown } from '@/components/SafeMarkdown';
import {
  getGameBySlug,
  getLeaderboard,
  getTournamentsList,
} from '@/lib/data/public';
import { formatFormatLabel, getFallbackGameCover } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) return { title: 'Game Not Found' };
  return {
    title: `${game.name} Arena`,
    description: game.description,
  };
}

async function GameDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) notFound();

  const [{ items: tournaments }, rankings] = await Promise.all([
    getTournamentsList({ game: game.slug, pageSize: 6 }),
    getLeaderboard({ entity: 'player', window: 'overall', gameSlug: game.slug, limit: 10 }),
  ]);

  const fallback = getFallbackGameCover(game.slug);

  return (
    <div className="esx-container py-10 md:py-14 space-y-12">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[#A1A1AA]">
        <Link href="/" className="hover:text-[#F8FAFC]">
          Home
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <Link href="/games" className="hover:text-[#F8FAFC]">
          Games
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <span className="text-[#F8FAFC]">{game.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_1fr] items-center rounded-2xl border border-white/[0.08] bg-[#1B1B24] p-6 md:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="purple">{game.genre}</Badge>
            <Badge variant="blue" className="gap-1.5">
              <GameSymbol slug={game.slug} className="h-3.5 w-3.5" />
              {game.short_code}
            </Badge>
          </div>
          <h1 className="mt-4 font-display text-3xl md:text-4xl font-bold text-[#F8FAFC] flex items-center gap-3">
            <GameSymbol slug={game.slug} className="h-8 w-8" />
            <span>{game.name}</span>
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#A1A1AA]">
            {game.description}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-[#14141B] p-4">
              <span className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
                Default Roster Size
              </span>
              <p className="mt-1 font-display text-lg font-bold text-[#F8FAFC] tabular-nums">
                {game.default_team_size}{' '}
                {game.default_team_size === 1 ? 'Player' : 'Players'}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-[#14141B] p-4">
              <span className="text-xs text-[#A1A1AA]">Supported Formats</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {game.supported_formats.map((fmt) => (
                  <span
                    key={fmt}
                    className="rounded border border-white/10 bg-[#1B1B24] px-2 py-0.5 text-xs text-[#F8FAFC]"
                  >
                    {formatFormatLabel(fmt)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#14141B]">
          <SafeImage
            src={game.cover_url || fallback}
            fallbackSrc={fallback}
            alt={game.name}
            fill
            preload
            sizes="(max-width: 1024px) 100vw, 560px"
            className="object-cover"
          />
        </div>
      </div>

      {game.game_info && (
        <Card>
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Competitive Rules & Title Overview
          </h2>
          <div className="mt-4">
            <SafeMarkdown content={game.game_info} />
          </div>
        </Card>
      )}

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-tracked text-[#C4B5FD]">Active Events</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F8FAFC]">
              {game.name} Tournaments
            </h2>
          </div>
          <Link
            href={`/tournaments?game=${game.slug}`}
            className="text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
          >
            View all in Arena
          </Link>
        </div>

        {tournaments.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
            title={`No active ${game.name} tournaments`}
            description="Check back soon or browse all active tournaments across other supported titles."
            ctaLabel="Browse All Tournaments"
            ctaHref="/tournaments"
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-tracked text-[#93C5FD]">Title Standings</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F8FAFC]">
              {game.name} Player Rankings
            </h2>
          </div>
          <Link
            href={`/leaderboards?game=${game.slug}`}
            className="text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
          >
            Full {game.short_code} Leaderboard
          </Link>
        </div>

        <LeaderboardTable
          entries={rankings}
          caption={`${game.name} top player rankings`}
        />
      </section>
    </div>
  );
}

export default function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <GameDetailContent params={params} />
    </Suspense>
  );
}
