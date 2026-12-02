'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  GameOptionPicker,
  GameQuickFilterStrip,
} from '@/components/ui/GameOptionPicker';
import type { Game } from '@/types/database';
import { cn } from '@/lib/utils';

const WINDOWS = [
  { id: 'overall', label: 'Overall' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
] as const;

export function LeaderboardControlsClient({
  games,
  entity,
  windowType,
  gameSlug,
  initialSearch,
}: {
  games: Game[];
  entity: 'player' | 'team';
  windowType: 'overall' | 'weekly' | 'monthly';
  gameSlug: string;
  initialSearch: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(initialSearch);

  const pushUpdate = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'all') params.delete(key);
      else params.set(key, val);
    });
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div
          role="group"
          aria-label="Entity switch"
          className="inline-flex rounded-xl border border-white/[0.08] bg-[#14141B] p-1 w-fit"
        >
          <button
            type="button"
            aria-pressed={entity === 'player'}
            onClick={() => pushUpdate({ entity: 'player' })}
            className={cn(
              'min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
              entity === 'player'
                ? 'bg-[#7C3AED] text-[#F8FAFC]'
                : 'text-[#A1A1AA] hover:text-[#F8FAFC]'
            )}
          >
            Players
          </button>
          <button
            type="button"
            aria-pressed={entity === 'team'}
            onClick={() => pushUpdate({ entity: 'team' })}
            className={cn(
              'min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
              entity === 'team'
                ? 'bg-[#7C3AED] text-[#F8FAFC]'
                : 'text-[#A1A1AA] hover:text-[#F8FAFC]'
            )}
          >
            Teams
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Time window"
          className="esx-snap-row no-scrollbar flex items-center gap-2"
        >
          {WINDOWS.map((win) => {
            const active = windowType === win.id;
            return (
              <button
                key={win.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => pushUpdate({ window: win.id })}
                className={cn(
                  'min-h-[40px] shrink-0 rounded-lg border px-4 py-1.5 text-sm font-medium transition-colors',
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#F8FAFC]'
                    : 'border-white/10 bg-[#14141B] text-[#A1A1AA] hover:text-[#F8FAFC]'
                )}
              >
                {win.label}
              </button>
            );
          })}
        </div>
      </div>

      <GameQuickFilterStrip
        games={games}
        activeGameSlug={gameSlug}
        onSelect={(slug) => pushUpdate({ game: slug })}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          pushUpdate({ q: search.trim() || null });
        }}
        className="grid grid-cols-1 gap-4 rounded-xl border border-white/[0.08] bg-[#14141B] p-4 sm:grid-cols-[1fr_260px_auto] sm:items-end"
      >
        <Input
          label="Search Competitor"
          type="search"
          placeholder={
            entity === 'player' ? 'Search gamer tag or username...' : 'Search team name or tag...'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <GameOptionPicker
          label="Filter by Game"
          games={games}
          value={gameSlug}
          onChange={(slug) => pushUpdate({ game: slug })}
          valueMode="slug"
          allOption={{
            value: 'all',
            label: 'All Titles',
            subtitle: 'Combined seasonal standings',
          }}
        />

        <Button type="submit" variant="primary" className="w-full sm:w-auto">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </Button>
      </form>
    </div>
  );
}
