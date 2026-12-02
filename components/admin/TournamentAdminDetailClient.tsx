'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, GitBranch, Users, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { BracketTree } from '@/components/public/BracketTree';
import { useToast } from '@/components/ui/Toast';
import {
  formatDateTime,
  formatFormatLabel,
  formatRegistrationStatusLabel,
  formatTournamentStatusLabel,
} from '@/lib/utils';
import type {
  Match,
  Tournament,
  TournamentRegistration,
  TournamentStanding,
} from '@/types/database';

export function TournamentAdminDetailClient({
  tournament,
  registrations,
  matches,
  standings,
}: {
  tournament: Tournament;
  registrations: TournamentRegistration[];
  matches: Match[];
  standings: TournamentStanding[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [rejectTarget, setRejectTarget] = useState<TournamentRegistration | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState('');
  const [cancelTarget, setCancelTarget] = useState<TournamentRegistration | null>(
    null
  );
  const [acting, setActing] = useState(false);
  const [initializingBracket, setInitializingBracket] = useState(false);

  const handleRegistrationAction = async (
    regId: string,
    action: 'approve' | 'reject' | 'cancel',
    reason?: string
  ) => {
    setActing(true);
    try {
      const res = await fetch(
        `/api/admin/tournaments/${tournament.id}/registrations/${regId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action,
            rejection_reason: reason || null,
          }),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Action failed',
          description: json.error,
        });
        return;
      }
      toast({
        variant: 'success',
        title: `Registration ${action}d`,
      });
      setRejectTarget(null);
      setRejectReason('');
      setCancelTarget(null);
      router.refresh();
    } finally {
      setActing(false);
    }
  };

  const handleInitBracket = async () => {
    setInitializingBracket(true);
    try {
      const res = await fetch(
        `/api/admin/tournaments/${tournament.id}/bracket`,
        { method: 'POST' }
      );
      const json = (await res.json()) as {
        error?: string;
        createdMatchesCount?: number;
      };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Could not initialize bracket',
          description: json.error,
        });
        return;
      }
      toast({
        variant: 'success',
        title: 'Bracket / Standings Initialized',
        description: `Created ${json.createdMatchesCount ?? 0} scheduled opening matches without inventing results.`,
      });
      router.refresh();
    } finally {
      setInitializingBracket(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/tournaments"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Tournaments
          </Link>
          <h1 className="mt-2 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            {tournament.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="purple">
              {formatTournamentStatusLabel(tournament.status)}
            </Badge>
            <Badge variant="blue">{formatFormatLabel(tournament.format)}</Badge>
            <span className="text-xs text-[#A1A1AA] tabular-nums">
              Starts {formatDateTime(tournament.starts_at)}
            </span>
          </div>
        </div>

        <Button
          variant="primary"
          onClick={handleInitBracket}
          loading={initializingBracket}
        >
          <GitBranch className="h-4 w-4" aria-hidden="true" />
          Initialize Opening Bracket / Standings
        </Button>
      </div>

      {/* Registrations Inspection & Approval */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />
            Registrations & Rosters ({registrations.length})
          </h2>
        </div>

        {registrations.length === 0 ? (
          <p className="text-sm text-[#A1A1AA] py-4">
            No registrations submitted for this tournament yet.
          </p>
        ) : (
          <div className="space-y-3">
            {registrations.map((reg) => {
              const label =
                reg.team?.name ??
                reg.profile?.gamer_tag ??
                reg.profile?.username ??
                'Participant';

              return (
                <div
                  key={reg.id}
                  className="rounded-xl border border-white/[0.08] bg-[#14141B] p-4 space-y-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-[#F8FAFC]">
                          {label}
                          {reg.team?.tag && (
                            <span className="ml-2 text-xs text-[#A1A1AA]">
                              [{reg.team.tag}]
                            </span>
                          )}
                        </p>
                        <Badge
                          variant={
                            reg.status === 'approved'
                              ? 'success'
                              : reg.status === 'rejected'
                                ? 'danger'
                                : reg.status === 'cancelled'
                                  ? 'default'
                                  : 'warning'
                          }
                        >
                          {formatRegistrationStatusLabel(reg.status)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
                        Submitted by @{reg.profile?.username ?? 'player'} •{' '}
                        {formatDateTime(reg.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {reg.status !== 'approved' && reg.status !== 'cancelled' && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={acting}
                          onClick={() =>
                            void handleRegistrationAction(reg.id, 'approve')
                          }
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve
                        </Button>
                      )}
                      {reg.status !== 'rejected' && reg.status !== 'cancelled' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRejectTarget(reg)}
                        >
                          <X className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                          Reject
                        </Button>
                      )}
                      {['submitted', 'pending', 'approved'].includes(reg.status) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setCancelTarget(reg)}
                        >
                          Cancel Entry
                        </Button>
                      )}
                    </div>
                  </div>

                  {Array.isArray(reg.roster_snapshot) &&
                    reg.roster_snapshot.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2.5">
                        {reg.roster_snapshot.map((m) => (
                          <span
                            key={m.user_id}
                            className="rounded border border-white/10 bg-[#1B1B24] px-2 py-0.5 text-xs text-[#A1A1AA]"
                          >
                            {m.gamer_tag || m.username} ({m.role})
                          </span>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Live Bracket / Standings */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Bracket & Standings Preview
          </h2>
          <Link
            href="/admin/matches"
            className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
          >
            Record Match Results →
          </Link>
        </div>

        <BracketTree
          format={tournament.format}
          matches={matches}
          standings={standings}
        />
      </Card>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Registration"
        description="Provide an optional reason communicated to the competitor."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (rejectTarget) {
              void handleRegistrationAction(
                rejectTarget.id,
                'reject',
                rejectReason
              );
            }
          }}
          className="space-y-4"
        >
          <Input
            label="Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Incomplete game IDs, ineligible region, etc."
          />
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRejectTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={acting}>
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            return handleRegistrationAction(cancelTarget.id, 'cancel');
          }
        }}
        title="Cancel Participant Entry?"
        description="This releases the tournament slot and notifies the registrant."
        confirmLabel="Cancel Entry"
        loading={acting}
      />
    </div>
  );
}
