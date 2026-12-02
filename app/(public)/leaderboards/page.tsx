import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LeaderboardControlsClient } from '@/components/public/LeaderboardControlsClient';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { Skeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { getActiveGames, getLeaderboard } from '@/lib/data/public';

export const metadata: Metadata = {
  title: 'Leaderboards',
  description:
    'Official overall, weekly, and monthly competitive player and team rankings derived from verified E-SPORT X match records.',
};

type SearchParamsInput = Promise<{
  entity?: string;
  window?: string;
  game?: string;
  q?: string;
}>;

async function LeaderboardContent({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  const sp = await searchParams;
  const entity = sp.entity === 'team' ? 'team' : 'player';
  const windowType =
    sp.window === 'weekly' || sp.window === 'monthly' ? sp.window : 'overall';
  const gameSlug = sp.game ?? 'all';
  const search = sp.q ?? '';

  const [games, entries] = await Promise.all([
    getActiveGames(),
    getLeaderboard({
      entity,
      window: windowType,
      gameSlug,
      search,
      limit: 100,
    }),
  ]);

  return (
    <div className="space-y-8">
      <LeaderboardControlsClient
        games={games}
        entity={entity}
        windowType={windowType}
        gameSlug={gameSlug}
        initialSearch={search}
      />
      <LeaderboardTable
        entries={entries}
        caption={`${windowType} ${entity} competitive leaderboard`}
      />
    </div>
  );
}

export default function LeaderboardsPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  return (
    <div className="esx-container py-12 md:py-16">
      <div className="mb-10 max-w-2xl">
        <p className="label-tracked text-[#93C5FD]">Verified Standings</p>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Global Leaderboards
        </h1>
        <p className="mt-3 text-base text-[#A1A1AA]">
          Rankings computed directly from verified match results and tournament points across overall, weekly, and monthly competitive windows.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-24 w-full" />
            <TableSkeleton rows={8} cols={6} />
          </div>
        }
      >
        <LeaderboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
