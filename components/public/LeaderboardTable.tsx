import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import type { LeaderboardEntry } from '@/types/database';

export function LeaderboardTable({
  entries,
  caption = 'Official competitive standings',
}: {
  entries: LeaderboardEntry[];
  caption?: string;
}) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
        title="No ranked standings yet"
        description="Official leaderboard points are recorded automatically once verified tournament matches are completed."
        ctaLabel="Browse Tournaments"
        ctaHref="/tournaments"
      />
    );
  }

  return (
    <>
      {/* Mobile Stacked Card Layout (<768px) — zero horizontal scrolling on small phones */}
      <div className="space-y-3 md:hidden" aria-label={caption}>
        {entries.map((entry) => {
          const href =
            entry.entity_type === 'player'
              ? `/players/${entry.slug_or_username}`
              : `/teams/${entry.slug_or_username}`;

          return (
            <div
              key={entry.entity_id}
              className="rounded-xl border border-white/[0.08] bg-[#1B1B24] p-4 shadow-[0_4px_18px_rgba(0,0,0,0.3)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {entry.rank <= 3 ? (
                    <Badge variant={entry.rank === 1 ? 'purple' : 'blue'}>
                      #{entry.rank}
                    </Badge>
                  ) : (
                    <span className="inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-md border border-white/10 bg-[#14141B] px-2 text-xs font-semibold text-[#A1A1AA] tabular-nums">
                      #{entry.rank}
                    </span>
                  )}
                  <Link href={href} className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]">
                      {entry.name}
                    </p>
                    {entry.subtitle && (
                      <p className="truncate text-xs text-[#A1A1AA]">{entry.subtitle}</p>
                    )}
                  </Link>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-display text-base font-bold text-[#F8FAFC] tabular-nums">
                    {entry.points.toLocaleString()}
                  </p>
                  <p className="text-[10px] uppercase tracking-[0.08em] text-[#A1A1AA]">
                    PTS
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-white/[0.06] bg-[#14141B] p-2.5 text-center text-xs tabular-nums">
                <div>
                  <span className="block text-[10px] uppercase text-[#A1A1AA]">Wins</span>
                  <span className="font-semibold text-[#10B981]">{entry.wins}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#A1A1AA]">Matches</span>
                  <span className="font-semibold text-[#F8FAFC]">{entry.matches_played}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#A1A1AA]">Win-Rate</span>
                  <span className="font-semibold text-[#C4B5FD]">{entry.win_rate}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tablet & Desktop Semantic Table (>=768px) */}
      <div
        tabIndex={0}
        role="region"
        aria-label={caption}
        className="hidden md:block overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#1B1B24] shadow-[0_6px_24px_rgba(0,0,0,0.4)]"
      >
        <table className="w-full min-w-[640px] border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-white/[0.08] bg-[#14141B]">
              <th scope="col" className="label-tracked px-5 py-3.5 text-[#A1A1AA] w-20">
                Rank
              </th>
              <th scope="col" className="label-tracked px-5 py-3.5 text-[#A1A1AA]">
                Competitor
              </th>
              <th scope="col" className="label-tracked px-5 py-3.5 text-[#A1A1AA] text-right">
                Points
              </th>
              <th scope="col" className="label-tracked px-5 py-3.5 text-[#A1A1AA] text-right">
                Wins
              </th>
              <th scope="col" className="label-tracked px-5 py-3.5 text-[#A1A1AA] text-right">
                Matches
              </th>
              <th scope="col" className="label-tracked px-5 py-3.5 text-[#A1A1AA] text-right">
                Win-Rate
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {entries.map((entry) => {
              const href =
                entry.entity_type === 'player'
                  ? `/players/${entry.slug_or_username}`
                  : `/teams/${entry.slug_or_username}`;

              return (
                <tr
                  key={entry.entity_id}
                  className="transition-colors hover:bg-white/[0.03]"
                >
                  <td className="px-5 py-4 tabular-nums">
                    {entry.rank <= 3 ? (
                      <Badge variant={entry.rank === 1 ? 'purple' : 'blue'}>
                        #{entry.rank}
                      </Badge>
                    ) : (
                      <span className="text-sm font-semibold text-[#A1A1AA]">
                        #{entry.rank}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      href={href}
                      className="group inline-flex flex-col"
                    >
                      <span className="text-sm font-semibold text-[#F8FAFC] group-hover:text-[#C4B5FD]">
                        {entry.name}
                      </span>
                      {entry.subtitle && (
                        <span className="text-xs text-[#A1A1AA]">{entry.subtitle}</span>
                      )}
                    </Link>
                  </td>
                  <td className="px-5 py-4 text-right font-display text-sm font-bold text-[#F8FAFC] tabular-nums">
                    {entry.points.toLocaleString()}
                  </td>
                  <td className="px-5 py-4 text-right text-sm text-[#10B981] font-medium tabular-nums">
                    {entry.wins}
                  </td>
                  <td className="px-5 py-4 text-right text-sm text-[#A1A1AA] tabular-nums">
                    {entry.matches_played}
                  </td>
                  <td className="px-5 py-4 text-right text-sm font-medium text-[#F8FAFC] tabular-nums">
                    {entry.win_rate}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
