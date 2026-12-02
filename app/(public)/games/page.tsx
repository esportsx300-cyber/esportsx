import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Gamepad2 } from 'lucide-react';
import { GameCard } from '@/components/public/GameCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardGridSkeleton } from '@/components/ui/Skeleton';
import { getActiveGames } from '@/lib/data/public';

export const metadata: Metadata = {
  title: 'Games Directory',
  description:
    'Explore active competitive esports titles on E-SPORT X including BGMI, Valorant, Free Fire, Call of Duty, and Fortnite.',
};

async function GamesGrid() {
  const games = await getActiveGames();
  if (games.length === 0) {
    return (
      <EmptyState
        icon={<Gamepad2 className="h-6 w-6" aria-hidden="true" />}
        title="No active games in catalog"
        description="Game titles will appear here dynamically once seeded or added in the Admin Console."
        ctaLabel="Browse Tournaments"
        ctaHref="/tournaments"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {games.map((game, idx) => (
        <GameCard key={game.id} game={game} preloadImage={idx < 3} />
      ))}
    </div>
  );
}

export default function GamesDirectoryPage() {
  return (
    <div className="esx-container py-12 md:py-16">
      <div className="mb-10 max-w-2xl">
        <p className="label-tracked text-[#C4B5FD]">Competitive Catalog</p>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Games Directory
        </h1>
        <p className="mt-3 text-base text-[#A1A1AA]">
          Select an official title to review format specifications, general rulesets,
          upcoming tournaments, and game-specific competitive rankings.
        </p>
      </div>

      <Suspense fallback={<CardGridSkeleton count={6} />}>
        <GamesGrid />
      </Suspense>
    </div>
  );
}
