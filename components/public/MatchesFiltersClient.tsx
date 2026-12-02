'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  GameOptionPicker,
  GameQuickFilterStrip,
} from '@/components/ui/GameOptionPicker';
import type { Game } from '@/types/database';
import { cn } from '@/lib/utils';

const MATCH_TABS = [
  { id: 'all', label: 'All Matches' },
  { id: 'live', label: 'Live' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'completed', label: 'Completed' },
];

export function MatchesFiltersClient({
  games,
  activeStatus,
  activeGame,
}: {
  games: Game[];
  activeStatus: string;
  activeGame: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === 'all') params.delete(key);
    else params.set(key, value);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div
          role="tablist"
          aria-label="Match status"
          className="esx-snap-row no-scrollbar flex items-center gap-2 pb-1"
        >
          {MATCH_TABS.map((tab) => {
            const selected = activeStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => updateFilter('status', tab.id)}
                className={cn(
                  'min-h-[42px] shrink-0 rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
                  selected
                    ? 'border-[#7C3AED] bg-[#7C3AED]/15 text-[#F8FAFC]'
                    : 'border-white/10 bg-[#14141B] text-[#A1A1AA] hover:text-[#F8FAFC]'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="w-full md:w-72">
          <GameOptionPicker
            label="Filter by Game"
            games={games}
            value={activeGame}
            onChange={(slug) => updateFilter('game', slug)}
            valueMode="slug"
            allOption={{
              value: 'all',
              label: 'All Titles',
              subtitle: 'Matches across all games',
            }}
          />
        </div>
      </div>

      <GameQuickFilterStrip
        games={games}
        activeGameSlug={activeGame}
        onSelect={(slug) => updateFilter('game', slug)}
      />
    </div>
  );
}
