'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Plus, Swords } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime, formatMatchStatusLabel } from '@/lib/utils';
import type {
  Match,
  MatchParticipantSummary,
  MatchStatus,
} from '@/types/database';

export function MatchesManagerClient({
  matches,
  tournaments,
  registrationsByTournament,
}: {
  matches: Match[];
  tournaments: Array<{ id: string; title: string; game_id: string }>;
  registrationsByTournament: Record<string, MatchParticipantSummary[]>;
}) {
  const router = useRouter();
  const { toast } = useToast();

  // Create match modal
  const [createOpen, setCreateOpen] = useState(false);
  const [tournamentId, setTournamentId] = useState(tournaments[0]?.id ?? '');
  const [roundNum, setRoundNum] = useState('1');
  const [matchNum, setMatchNum] = useState('1');
  const [stageName, setStageName] = useState('Round 1');
  const [partA, setPartA] = useState('');
  const [partB, setPartB] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [creating, setCreating] = useState(false);

  // Result modal
  const [resultTarget, setResultTarget] = useState<Match | null>(null);
  const [scoreA, setScoreA] = useState('0');
  const [scoreB, setScoreB] = useState('0');
  const [winnerRegId, setWinnerRegId] = useState('');
  const [matchStatus, setMatchStatus] = useState<MatchStatus>('completed');
  const [resultNotes, setResultNotes] = useState('');
  const [confirmOverrideOpen, setConfirmOverrideOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const tournamentParticipants = registrationsByTournament[tournamentId] ?? [];

  const openResultModal = (m: Match) => {
    setResultTarget(m);
    setScoreA(String(m.score_a ?? 0));
    setScoreB(String(m.score_b ?? 0));
    setWinnerRegId(m.winner_reg_id ?? m.participant_a_reg_id ?? '');
    setMatchStatus(m.status === 'cancelled' ? 'cancelled' : 'completed');
    setResultNotes(m.result_notes ?? '');
  };

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (partA && partB && partA === partB) {
      toast({
        variant: 'error',
        title: 'Invalid Matchup',
        description: 'Participant A and Participant B cannot be the same entry.',
      });
      return;
    }
    if (!scheduledAt || Number.isNaN(new Date(scheduledAt).getTime())) {
      toast({
        variant: 'error',
        title: 'Invalid Date',
        description: 'Enter a valid scheduled date and time.',
      });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/admin/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournament_id: tournamentId,
          round_number: roundNum,
          match_number: matchNum,
          stage_name: stageName,
          participant_a_reg_id: partA || null,
          participant_b_reg_id: partB || null,
          scheduled_at: scheduledAt,
          status: 'scheduled',
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Could not create match',
          description: json.error,
        });
        return;
      }
      toast({ variant: 'success', title: 'Match Scheduled' });
      setCreateOpen(false);
      router.refresh();
    } finally {
      setCreating(false);
    }
  };

  const executeResultSubmit = async () => {
    if (!resultTarget) return;
    setPublishing(true);
    try {
      const res = await fetch(`/api/admin/matches/${resultTarget.id}/result`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          score_a: scoreA,
          score_b: scoreB,
          winner_reg_id: matchStatus === 'completed' ? winnerRegId || null : null,
          status: matchStatus,
          result_notes: resultNotes || null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Failed to publish result',
          description: json.error,
        });
        setConfirmOverrideOpen(false);
        return;
      }

      toast({
        variant: 'success',
        title: 'Official Match Result Recorded',
        description:
          'Standings, leaderboard points, and audit logs updated atomically.',
      });
      setConfirmOverrideOpen(false);
      setResultTarget(null);
      router.refresh();
    } finally {
      setPublishing(false);
    }
  };

  const handlePublishClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultTarget) return;
    if (matchStatus === 'completed' && !winnerRegId) {
      toast({
        variant: 'error',
        title: 'Winner Required',
        description: 'Select the official match winner before publishing.',
      });
      return;
    }
    if (resultTarget.status === 'completed') {
      setConfirmOverrideOpen(true);
    } else {
      void executeResultSubmit();
    }
  };

  const columns: DataTableColumn<Match>[] = [
    {
      key: 'match',
      header: 'Matchup',
      sortValue: (m) =>
        `${m.participant_a?.display_name ?? 'TBD'} vs ${m.participant_b?.display_name ?? 'TBD'}`,
      render: (m) => (
        <div>
          <p className="font-semibold text-[#F8FAFC]">
            {m.participant_a?.display_name ?? 'TBD'} vs{' '}
            {m.participant_b?.display_name ?? 'TBD'}
          </p>
          <p className="text-xs text-[#A1A1AA]">
            {m.tournament?.title ?? 'Tournament'} • {m.stage_name} (#{m.match_number})
          </p>
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Score',
      render: (m) => (
        <span className="font-display font-bold tabular-nums">
          {m.score_a ?? '—'} : {m.score_b ?? '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (m) => m.status,
      render: (m) => (
        <Badge
          variant={
            m.status === 'live'
              ? 'success'
              : m.status === 'scheduled'
                ? 'purple'
                : m.status === 'cancelled'
                  ? 'danger'
                  : 'default'
          }
        >
          {formatMatchStatusLabel(m.status)}
        </Badge>
      ),
    },
    {
      key: 'scheduled',
      header: 'Scheduled',
      sortValue: (m) => m.scheduled_at,
      render: (m) => (
        <span className="text-xs text-[#A1A1AA] tabular-nums">
          {formatDateTime(m.scheduled_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (m) => (
        <Button size="sm" variant="primary" onClick={() => openResultModal(m)}>
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {m.status === 'completed' ? 'Override Result' : 'Publish Result'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label-tracked text-[#3B82F6]">Match Operations</p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            Matches & Official Results
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Schedule bracket fixtures and publish verified outcomes directly to standings and leaderboards.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setCreateOpen(true)}
          disabled={tournaments.length === 0}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Match
        </Button>
      </div>

      <DataTable
        data={matches}
        columns={columns}
        rowKey={(m) => m.id}
        searchPlaceholder="Search tournament, stage, or participant..."
        searchValue={(m) =>
          `${m.tournament?.title ?? ''} ${m.stage_name} ${m.participant_a?.display_name ?? ''} ${m.participant_b?.display_name ?? ''}`
        }
        filterLabel="Match Status"
        filterOptions={[
          { value: 'scheduled', label: 'Scheduled' },
          { value: 'live', label: 'Live' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
        ]}
        filterValue={(m) => m.status}
        emptyIcon={<Swords className="h-6 w-6" aria-hidden="true" />}
        emptyTitle="No matches scheduled yet"
        caption="Admin match management table"
      />

      {/* Create Match Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule New Match"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateMatch} className="space-y-4">
          <Select
            label="Tournament"
            required
            value={tournamentId}
            onChange={(e) => {
              setTournamentId(e.target.value);
              setPartA('');
              setPartB('');
            }}
          >
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Round #"
              type="number"
              min={1}
              required
              value={roundNum}
              onChange={(e) => setRoundNum(e.target.value)}
            />
            <Input
              label="Match #"
              type="number"
              min={1}
              required
              value={matchNum}
              onChange={(e) => setMatchNum(e.target.value)}
            />
            <Input
              label="Stage Name"
              required
              value={stageName}
              onChange={(e) => setStageName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Participant A"
              value={partA}
              onChange={(e) => setPartA(e.target.value)}
            >
              <option value="">TBD</option>
              {tournamentParticipants.map((p) => (
                <option key={p.registration_id} value={p.registration_id}>
                  {p.display_name}
                </option>
              ))}
            </Select>

            <Select
              label="Participant B"
              value={partB}
              onChange={(e) => setPartB(e.target.value)}
            >
              <option value="">TBD</option>
              {tournamentParticipants.map((p) => (
                <option key={p.registration_id} value={p.registration_id}>
                  {p.display_name}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Scheduled Date & Time (UTC)"
            type="datetime-local"
            required
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creating}>
              Create Match
            </Button>
          </div>
        </form>
      </Modal>

      {/* Publish Official Result Modal */}
      <Modal
        open={Boolean(resultTarget)}
        onClose={() => setResultTarget(null)}
        title="Publish Match Status & Official Result"
        description={
          resultTarget
            ? `${resultTarget.participant_a?.display_name ?? 'TBD'} vs ${resultTarget.participant_b?.display_name ?? 'TBD'}`
            : undefined
        }
      >
        {resultTarget && (
          <form onSubmit={handlePublishClick} className="space-y-4">
            <Select
              label="Match Status"
              value={matchStatus}
              onChange={(e) => setMatchStatus(e.target.value as MatchStatus)}
            >
              <option value="scheduled">Scheduled</option>
              <option value="live">Live</option>
              <option value="completed">Completed (Official Result)</option>
              <option value="cancelled">Cancelled</option>
            </Select>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label={resultTarget.participant_a?.display_name ?? 'Score A'}
                type="number"
                min={0}
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                required
              />
              <Input
                label={resultTarget.participant_b?.display_name ?? 'Score B'}
                type="number"
                min={0}
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                required
              />
            </div>

            {matchStatus === 'completed' && (
              <Select
                label="Official Winner"
                required
                value={winnerRegId}
                onChange={(e) => setWinnerRegId(e.target.value)}
              >
                <option value="">Select Winner...</option>
                {resultTarget.participant_a_reg_id && (
                  <option value={resultTarget.participant_a_reg_id}>
                    {resultTarget.participant_a?.display_name ?? 'Participant A'}
                  </option>
                )}
                {resultTarget.participant_b_reg_id && (
                  <option value={resultTarget.participant_b_reg_id}>
                    {resultTarget.participant_b?.display_name ?? 'Participant B'}
                  </option>
                )}
              </Select>
            )}

            <Textarea
              label="Official Verification Notes"
              rows={2}
              value={resultNotes}
              onChange={(e) => setResultNotes(e.target.value)}
              placeholder="Map scores, verification reference, or override reason..."
            />

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => setResultTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={publishing}>
                {resultTarget.status === 'completed'
                  ? 'Review Override'
                  : 'Publish Official Result'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={confirmOverrideOpen}
        onClose={() => setConfirmOverrideOpen(false)}
        onConfirm={executeResultSubmit}
        title="Override Official Match Result?"
        description="This match already has a verified completed result. Overriding will recompute tournament standings, replace leaderboard points for this match, and record an audit log entry."
        confirmLabel="Confirm Override"
        loading={publishing}
      />
    </div>
  );
}
