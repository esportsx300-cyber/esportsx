'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import {
  GameOptionPicker,
  GameQuickFilterStrip,
} from '@/components/ui/GameOptionPicker';
import { Drawer } from '@/components/ui/Drawer';
import type { Game } from '@/types/database';
import { cn } from '@/lib/utils';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

export function TournamentStatusTabs({ activeStatus }: { activeStatus: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleSelect = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === 'all') params.delete('status');
    else params.set('status', status);
    params.delete('page');
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div
      role="tablist"
      aria-label="Filter tournaments by status"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      {STATUS_TABS.map((tab) => {
        const selected = activeStatus === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => handleSelect(tab.id)}
            className={cn(
              'min-h-[42px] shrink-0 rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
              selected
                ? 'border-[#7C3AED] bg-[#7C3AED]/15 text-[#F8FAFC]'
                : 'border-white/10 bg-[#14141B] text-[#A1A1AA] hover:border-white/20 hover:text-[#F8FAFC]'
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function TournamentGameQuickBar({
  games,
  activeGame,
}: {
  games: Game[];
  activeGame: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleSelectGame = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!slug || slug === 'all') params.delete('game');
    else params.set('game', slug);
    params.delete('page');
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <GameQuickFilterStrip
      games={games}
      activeGameSlug={activeGame || 'all'}
      onSelect={handleSelectGame}
    />
  );
}

export function TournamentFiltersPanel({ games }: { games: Game[] }) {
  const searchParams = useSearchParams();
  return <TournamentFiltersPanelInner key={searchParams.toString()} games={games} />;
}

function TournamentFiltersPanelInner({ games }: { games: Game[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [game, setGame] = useState(searchParams.get('game') ?? 'all');
  const [format, setFormat] = useState(searchParams.get('format') ?? 'all');
  const [regStatus, setRegStatus] = useState(searchParams.get('regStatus') ?? 'all');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') ?? '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') ?? '');
  const [minPrize, setMinPrize] = useState(searchParams.get('minPrize') ?? 'all');

  const applyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const setOrDel = (key: string, val: string, defaultVal = '') => {
      if (!val || val === defaultVal) params.delete(key);
      else params.set(key, val);
    };
    setOrDel('q', q.trim());
    setOrDel('game', game, 'all');
    setOrDel('format', format, 'all');
    setOrDel('regStatus', regStatus, 'all');
    setOrDel('dateFrom', dateFrom);
    setOrDel('dateTo', dateTo);
    setOrDel('minPrize', minPrize, 'all');
    params.delete('page');

    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
    setMobileOpen(false);
  };

  const resetFilters = () => {
    setQ('');
    setGame('all');
    setFormat('all');
    setRegStatus('all');
    setDateFrom('');
    setDateTo('');
    setMinPrize('all');
    const params = new URLSearchParams();
    const currentStatus = searchParams.get('status');
    if (currentStatus) params.set('status', currentStatus);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
    setMobileOpen(false);
  };

  const filterForm = (
    <form onSubmit={applyFilters} className="space-y-4">
      <Input
        label="Search Title"
        type="search"
        placeholder="e.g. Masters Cup"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        spellCheck={false}
      />

      <GameOptionPicker
        label="Game"
        games={games}
        value={game}
        onChange={setGame}
        valueMode="slug"
        allOption={{
          value: 'all',
          label: 'All Active Games',
          subtitle: 'Show every supported title',
        }}
      />

      <Select
        label="Format"
        value={format}
        onChange={(e) => setFormat(e.target.value)}
      >
        <option value="all">All Formats</option>
        <option value="single_elimination">Single Elimination</option>
        <option value="double_elimination">Double Elimination</option>
        <option value="round_robin">Round Robin</option>
        <option value="swiss">Swiss</option>
        <option value="points">Points / Battle Royale</option>
      </Select>

      <Select
        label="Registration Status"
        value={regStatus}
        onChange={(e) => setRegStatus(e.target.value)}
      >
        <option value="all">Any Registration State</option>
        <option value="open">Open Slots</option>
        <option value="full">Full Capacity</option>
        <option value="closed">Registration Closed</option>
      </Select>

      <Select
        label="Minimum Prize Pool"
        value={minPrize}
        onChange={(e) => setMinPrize(e.target.value)}
      >
        <option value="all">Any Prize Pool</option>
        <option value="500">$500+</option>
        <option value="1000">$1,000+</option>
        <option value="5000">$5,000+</option>
        <option value="10000">$10,000+</option>
      </Select>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <Input
          label="Starts After"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <Input
          label="Starts Before"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
      </div>

      <div className="pt-2 flex flex-col gap-2.5">
        <Button type="submit" variant="primary" className="w-full">
          <Search className="h-4 w-4" aria-hidden="true" />
          Apply Filters
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={resetFilters}
          className="w-full"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset All
        </Button>
      </div>
    </form>
  );

  return (
    <>
      <div className="lg:hidden">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setMobileOpen(true)}
          className="w-full sm:w-auto"
        >
          <Filter className="h-4 w-4" aria-hidden="true" />
          Filters & Search
        </Button>

        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          title="Filter Tournaments"
        >
          {filterForm}
        </Drawer>
      </div>

      <aside
        aria-label="Tournament filters"
        className="hidden lg:block rounded-xl border border-white/[0.08] bg-[#14141B] p-6 h-fit sticky top-24"
      >
        <h2 className="font-display text-base font-semibold text-[#F8FAFC] mb-5">
          Filter Arena
        </h2>
        {filterForm}
      </aside>
    </>
  );
}
