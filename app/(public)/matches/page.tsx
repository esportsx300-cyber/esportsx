import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Swords } from 'lucide-react';
import { MatchCard } from '@/components/public/MatchCard';
import { MatchesFiltersClient } from '@/components/public/MatchesFiltersClient';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardGridSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { getActiveGames, getMatchesList } from '@/lib/data/public';

export const metadata: Metadata = {
  title: 'Match Center',
  description:
    'Live, scheduled, and completed official matches across all active E-SPORT X tournaments.',
};

type SearchParamsInput = Promise<{
  status?: string;
  game?: string;
}>;

async function MatchesContent({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  const sp = await searchParams;
  const status = sp.status ?? 'all';
  const gameSlug = sp.game ?? 'all';

  const [games, matches] = await Promise.all([
    getActiveGames(),
    getMatchesList({ status, gameSlug, limit: 40 }),
  ]);

  return (
    <div className="space-y-8">
      <MatchesFiltersClient
        games={games}
        activeStatus={status}
        activeGame={gameSlug}
      />

      {matches.length === 0 ? (
        <EmptyState
          icon={<Swords className="h-6 w-6" aria-hidden="true" />}
          title="No matches found"
          description="No matches matched the selected status or title filter. Scheduled bracket fixtures appear here once published."
          ctaLabel="Browse Tournaments"
          ctaHref="/tournaments"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MatchesPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  return (
    <div className="esx-container py-12 md:py-16">
      <div className="mb-10 max-w-2xl">
        <p className="label-tracked text-[#C4B5FD]">Live Fixtures</p>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Match Center
        </h1>
        <p className="mt-3 text-base text-[#A1A1AA]">
          Track active series, scheduled match times, and verified official outcomes across every competitive bracket.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-14 w-full" />
            <CardGridSkeleton count={4} />
          </div>
        }
      >
        <MatchesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
