import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { TournamentCard } from '@/components/public/TournamentCard';
import {
  TournamentFiltersPanel,
  TournamentGameQuickBar,
  TournamentStatusTabs,
} from '@/components/public/TournamentFiltersClient';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardGridSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { getActiveGames, getTournamentsList } from '@/lib/data/public';

export const metadata: Metadata = {
  title: 'Tournaments Arena',
  description:
    'Browse verified esports tournaments by game, competitive format, registration availability, schedule, and prize pool.',
};

type SearchParamsInput = Promise<{
  status?: string;
  q?: string;
  game?: string;
  format?: string;
  regStatus?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrize?: string;
  page?: string;
}>;

async function TournamentsContent({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const pageSize = 9;
  const activeStatus = sp.status ?? 'all';

  const [games, { items, total }] = await Promise.all([
    getActiveGames(),
    getTournamentsList({
      status: activeStatus,
      q: sp.q,
      game: sp.game,
      format: sp.format,
      regStatus: sp.regStatus,
      dateFrom: sp.dateFrom,
      dateTo: sp.dateTo,
      minPrize: sp.minPrize,
      page,
      pageSize,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    Object.entries(sp).forEach(([k, v]) => {
      if (v && k !== 'page') params.set(k, v);
    });
    if (targetPage > 1) params.set('page', String(targetPage));
    const qs = params.toString();
    return qs ? `/tournaments?${qs}` : '/tournaments';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <TournamentStatusTabs activeStatus={activeStatus} />
        <p className="text-sm text-[#A1A1AA] tabular-nums">
          {total} {total === 1 ? 'tournament' : 'tournaments'} found
        </p>
      </div>

      <TournamentGameQuickBar games={games} activeGame={sp.game ?? 'all'} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        <TournamentFiltersPanel games={games} />

        <div className="min-w-0 space-y-8">
          {items.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
              title="No matching tournaments"
              description="No competitive events matched your active filters, or organizers have not published tournaments in this category yet."
              ctaLabel="Clear Filters"
              ctaHref="/tournaments"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {items.map((tournament, idx) => (
                  <TournamentCard
                    key={tournament.id}
                    tournament={tournament}
                    preloadImage={idx < 3}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Tournament pagination"
                  className="flex items-center justify-between border-t border-white/[0.08] pt-6"
                >
                  <p className="text-sm text-[#A1A1AA] tabular-nums">
                    Page {page} of {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    {page > 1 && (
                      <Link
                        href={buildPageHref(page - 1)}
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-white/10 bg-[#14141B] px-4 py-2 text-sm font-medium text-[#F8FAFC] hover:border-[#7C3AED]/50"
                      >
                        Previous
                      </Link>
                    )}
                    {page < totalPages && (
                      <Link
                        href={buildPageHref(page + 1)}
                        className="inline-flex min-h-[40px] items-center rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-[#F8FAFC] hover:bg-[#6D28D9]"
                      >
                        Next
                      </Link>
                    )}
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TournamentsPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  return (
    <div className="esx-container py-12 md:py-16">
      <div className="mb-10 max-w-2xl">
        <p className="label-tracked text-[#C4B5FD]">Competitive Arena</p>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Tournaments
        </h1>
        <p className="mt-3 text-base text-[#A1A1AA]">
          Discover official competitions across verified titles, filter by format and schedule,
          and lock in your roster before registration closes.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-11 w-80" />
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
              <Skeleton className="hidden lg:block h-96 w-full" />
              <CardGridSkeleton count={6} />
            </div>
          </div>
        }
      >
        <TournamentsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
