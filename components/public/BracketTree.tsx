import Link from 'next/link';
import { GitBranch } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateTime, formatMatchStatusLabel } from '@/lib/utils';
import type { Match, TournamentFormat, TournamentStanding } from '@/types/database';

export function BracketTree({
  format,
  matches,
  standings,
}: {
  format: TournamentFormat;
  matches: Match[];
  standings: TournamentStanding[];
}) {
  const isStandingsFormat =
    format === 'round_robin' || format === 'swiss' || format === 'points';

  if (isStandingsFormat) {
    if (standings.length === 0 && matches.length === 0) {
      return (
        <EmptyState
          icon={<GitBranch className="h-6 w-6" aria-hidden="true" />}
          title="Standings not published yet"
          description="Official tournament standings and match schedules will appear here once the organizer publishes the bracket."
        />
      );
    }

    return (
      <div className="space-y-8">
        {standings.length > 0 && (
          <div
            tabIndex={0}
            role="region"
            aria-label="Tournament standings"
            className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#1B1B24]"
          >
            <table className="w-full min-w-[540px] border-collapse text-left">
              <caption className="sr-only">Official tournament standings</caption>
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#14141B]">
                  <th scope="col" className="label-tracked px-5 py-3 text-[#A1A1AA]">
                    Pos
                  </th>
                  <th scope="col" className="label-tracked px-5 py-3 text-[#A1A1AA]">
                    Participant
                  </th>
                  <th scope="col" className="label-tracked px-5 py-3 text-[#A1A1AA] text-right">
                    Played
                  </th>
                  <th scope="col" className="label-tracked px-5 py-3 text-[#A1A1AA] text-right">
                    W / L
                  </th>
                  <th scope="col" className="label-tracked px-5 py-3 text-[#A1A1AA] text-right">
                    Points
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {standings.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="px-5 py-3.5 text-sm font-semibold text-[#F8FAFC] tabular-nums">
                      #{row.placement ?? idx + 1}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-medium text-[#F8FAFC]">
                      {row.participant?.display_name ?? 'Participant'}
                      {row.participant?.tag && (
                        <span className="ml-2 text-xs text-[#A1A1AA]">
                          [{row.participant.tag}]
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right text-sm text-[#A1A1AA] tabular-nums">
                      {row.matches_played}
                    </td>
                    <td className="px-5 py-3.5 text-right text-sm tabular-nums">
                      <span className="text-[#10B981]">{row.wins}</span> /{' '}
                      <span className="text-[#EF4444]">{row.losses}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-display text-sm font-bold text-[#F8FAFC] tabular-nums">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {matches.length > 0 && <RoundsGrid matches={matches} />}
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <EmptyState
        icon={<GitBranch className="h-6 w-6" aria-hidden="true" />}
        title="Bracket not published yet"
        description="Once registration closes and participants are seeded, the elimination bracket will populate from verified database match records."
      />
    );
  }

  return <RoundsGrid matches={matches} />;
}

function RoundsGrid({ matches }: { matches: Match[] }) {
  const roundMap = new Map<number, Match[]>();
  for (const m of matches) {
    const list = roundMap.get(m.round_number) ?? [];
    list.push(m);
    roundMap.set(m.round_number, list);
  }
  const rounds = Array.from(roundMap.entries()).sort((a, b) => a[0] - b[0]);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max gap-6">
        {rounds.map(([roundNum, roundMatches]) => (
          <div key={roundNum} className="w-72 shrink-0 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <h3 className="label-tracked text-[#F8FAFC]">
                {roundMatches[0]?.stage_name || `Round ${roundNum}`}
              </h3>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {roundMatches.length} {roundMatches.length === 1 ? 'match' : 'matches'}
              </span>
            </div>

            <div className="space-y-3">
              {roundMatches.map((m) => {
                const winA = m.winner_reg_id && m.winner_reg_id === m.participant_a_reg_id;
                const winB = m.winner_reg_id && m.winner_reg_id === m.participant_b_reg_id;
                return (
                  <Link
                    key={m.id}
                    href={`/matches/${m.id}`}
                    className="block rounded-xl border border-white/[0.08] bg-[#1B1B24] p-3.5 transition-colors hover:border-[#7C3AED]/50"
                  >
                    <div className="mb-2 flex items-center justify-between text-[11px] text-[#A1A1AA] tabular-nums">
                      <span>Match #{m.match_number}</span>
                      <Badge
                        variant={
                          m.status === 'live'
                            ? 'success'
                            : m.status === 'completed'
                              ? 'default'
                              : 'purple'
                        }
                      >
                        {formatMatchStatusLabel(m.status)}
                      </Badge>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span
                          className={`truncate ${
                            winA ? 'font-semibold text-[#10B981]' : 'text-[#F8FAFC]'
                          }`}
                        >
                          {m.participant_a?.display_name ?? 'TBD'}
                        </span>
                        <span className="font-display font-bold tabular-nums text-[#F8FAFC]">
                          {m.score_a ?? '-'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span
                          className={`truncate ${
                            winB ? 'font-semibold text-[#10B981]' : 'text-[#F8FAFC]'
                          }`}
                        >
                          {m.participant_b?.display_name ?? 'TBD'}
                        </span>
                        <span className="font-display font-bold tabular-nums text-[#F8FAFC]">
                          {m.score_b ?? '-'}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-[11px] text-[#71717A] tabular-nums">
                      {formatDateTime(m.scheduled_at)}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
