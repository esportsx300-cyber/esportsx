'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  ShieldAlert,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { Tabs } from '@/components/ui/Tabs';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { SafeMarkdown } from '@/components/SafeMarkdown';
import { BracketTree } from '@/components/public/BracketTree';
import {
  formatDateTime,
  formatRegistrationStatusLabel,
} from '@/lib/utils';
import type {
  Match,
  Team,
  Tournament,
  TournamentRegistration,
  TournamentStanding,
} from '@/types/database';

export interface EligibleTeamOption {
  team: Team;
  memberCount: number;
  isLeader: boolean;
}

export function TournamentDetailClient({
  tournament,
  participants,
  matches,
  standings,
  userRegistration,
  eligibleTeams,
  isAuthenticated,
  deadlinePassed,
}: {
  tournament: Tournament;
  participants: TournamentRegistration[];
  matches: Match[];
  standings: TournamentStanding[];
  userRegistration: TournamentRegistration | null;
  eligibleTeams: EligibleTeamOption[];
  isAuthenticated: boolean;
  deadlinePassed: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [participantSearch, setParticipantSearch] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    eligibleTeams[0]?.team.id ?? ''
  );
  const [entryMode, setEntryMode] = useState<'solo' | 'team'>(
    tournament.registration_type === 'team' ? 'team' : 'solo'
  );
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filled = tournament.filled_slots ?? 0;
  const isFull = filled >= tournament.max_slots;
  const isClosed =
    tournament.status !== 'published' || deadlinePassed || isFull;

  const filteredParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter((p) => {
      const teamName = p.team?.name.toLowerCase() ?? '';
      const teamTag = p.team?.tag.toLowerCase() ?? '';
      const userName = p.profile?.username.toLowerCase() ?? '';
      const gamerTag = p.profile?.gamer_tag?.toLowerCase() ?? '';
      return (
        teamName.includes(q) ||
        teamTag.includes(q) ||
        userName.includes(q) ||
        gamerTag.includes(q)
      );
    });
  }, [participants, participantSearch]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId: tournament.id,
          teamId: entryMode === 'team' ? selectedTeamId || null : null,
        }),
      });
      const json = (await res.json()) as { error?: string; status?: string };
      if (!res.ok) {
        setFormError(json.error || 'Could not complete registration.');
        toast({
          variant: 'error',
          title: 'Registration failed',
          description: json.error || 'Please check eligibility requirements.',
        });
        return;
      }

      toast({
        variant: 'success',
        title:
          json.status === 'approved'
            ? 'Registration Approved'
            : 'Registration Submitted',
        description:
          json.status === 'approved'
            ? 'Your competitive slot is confirmed.'
            : 'Your entry is pending organizer review.',
      });
      router.refresh();
    } catch {
      setFormError('Network error while submitting registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!userRegistration) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/registrations/${userRegistration.id}/cancel`, {
        method: 'POST',
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Cancellation failed',
          description: json.error || 'Unable to cancel registration.',
        });
        return;
      }
      toast({
        variant: 'info',
        title: 'Registration cancelled',
        description: 'Your slot has been released cleanly.',
      });
      setConfirmCancelOpen(false);
      router.refresh();
    } finally {
      setCancelling(false);
    }
  };

  const canCancel =
    userRegistration &&
    ['submitted', 'pending', 'approved'].includes(userRegistration.status) &&
    tournament.status === 'published' &&
    !deadlinePassed;

  const tabs = [
    {
      id: 'overview',
      label: 'Overview & Rules',
      content: (
        <div className="space-y-8">
          <Card>
            <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
              Tournament Brief
            </h2>
            <div className="mt-4">
              <SafeMarkdown content={tournament.description} />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                Schedule Milestones
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2.5">
                  <dt className="text-[#A1A1AA]">Registration Deadline</dt>
                  <dd className="font-medium text-[#F8FAFC] tabular-nums text-right">
                    {formatDateTime(tournament.registration_deadline)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2.5">
                  <dt className="text-[#A1A1AA]">Tournament Starts</dt>
                  <dd className="font-medium text-[#F8FAFC] tabular-nums text-right">
                    {formatDateTime(tournament.starts_at)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#A1A1AA]">Scheduled Ends</dt>
                  <dd className="font-medium text-[#F8FAFC] tabular-nums text-right">
                    {formatDateTime(tournament.ends_at)}
                  </dd>
                </div>
              </dl>
            </Card>

            <Card>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                Prize Distribution
              </h2>
              {Array.isArray(tournament.prize_distribution) &&
              tournament.prize_distribution.length > 0 ? (
                <ul className="mt-4 space-y-2.5">
                  {tournament.prize_distribution.map((tier, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#14141B] px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-[#F8FAFC]">{tier.place}</span>
                      <span className="font-display font-bold text-[#F59E0B] tabular-nums">
                        {tier.reward}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-[#A1A1AA]">
                  Total Prize Pool: <strong className="text-[#F8FAFC]">{tournament.prize_pool}</strong>
                </p>
              )}
            </Card>
          </div>

          <Card>
            <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
              Eligibility & Official Ruleset
            </h2>
            {tournament.eligibility && (
              <div className="mt-4 rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 p-4 text-sm text-[#F8FAFC]">
                <span className="label-tracked text-[#93C5FD] block mb-1">
                  Eligibility Requirement
                </span>
                {tournament.eligibility}
              </div>
            )}
            <div className="mt-5">
              <SafeMarkdown content={tournament.rules} />
            </div>
          </Card>
        </div>
      ),
    },
    {
      id: 'participants',
      label: 'Participants / Teams',
      badge: participants.length,
      content: (
        <div className="space-y-6">
          <div className="max-w-sm">
            <Input
              label="Search Approved Roster"
              type="search"
              placeholder="Search team or gamer tag..."
              value={participantSearch}
              onChange={(e) => setParticipantSearch(e.target.value)}
            />
          </div>

          {filteredParticipants.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" aria-hidden="true" />}
              title={
                participants.length === 0
                  ? 'No approved participants yet'
                  : 'No participants match your search'
              }
              description={
                participants.length === 0
                  ? 'Approved players and teams will appear here once entries are verified.'
                  : 'Try another team name, tag, or player handle.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredParticipants.map((reg) => {
                const displayName =
                  reg.team?.name ??
                  reg.profile?.gamer_tag ??
                  reg.profile?.username ??
                  'Competitor';
                const href = reg.team
                  ? `/teams/${reg.team.slug}`
                  : reg.profile
                    ? `/players/${reg.profile.username}`
                    : '#';
                return (
                  <Card key={reg.id} padding="md" className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          href={href}
                          className="font-display text-base font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                        >
                          {displayName}
                          {reg.team?.tag && (
                            <span className="ml-2 text-xs text-[#A1A1AA]">
                              [{reg.team.tag}]
                            </span>
                          )}
                        </Link>
                        <p className="text-xs text-[#A1A1AA]">
                          Submitted by @{reg.profile?.username ?? 'player'}
                        </p>
                      </div>
                      <Badge variant="success">Approved</Badge>
                    </div>

                    {Array.isArray(reg.roster_snapshot) &&
                      reg.roster_snapshot.length > 0 && (
                        <div className="border-t border-white/[0.06] pt-3">
                          <p className="text-[11px] uppercase tracking-[0.08em] text-[#A1A1AA] mb-2">
                            Locked Roster ({reg.roster_snapshot.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {reg.roster_snapshot.map((member) => (
                              <Link
                                key={member.user_id}
                                href={`/players/${member.username}`}
                                className="rounded-md border border-white/[0.08] bg-[#14141B] px-2.5 py-1 text-xs text-[#F8FAFC] hover:border-[#7C3AED]/50"
                              >
                                {member.gamer_tag || member.username}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'bracket',
      label: 'Bracket / Standings',
      content: (
        <BracketTree
          format={tournament.format}
          matches={matches}
          standings={standings}
        />
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          ariaLabel="Tournament sections"
        />
      </div>

      <aside className="space-y-6">
        <Card className="sticky top-24 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              Entry & Eligibility
            </h2>
            <Trophy className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#14141B] p-4 space-y-2.5 text-sm">
            <div className="flex justify-between tabular-nums">
              <span className="text-[#A1A1AA]">Entry Mode</span>
              <span className="font-medium text-[#F8FAFC] capitalize">
                {tournament.registration_type === 'both'
                  ? 'Solo or Team'
                  : tournament.registration_type}
              </span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-[#A1A1AA]">Required Roster Size</span>
              <span className="font-medium text-[#F8FAFC]">
                {tournament.team_size} {tournament.team_size === 1 ? 'Player' : 'Players'}
              </span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-[#A1A1AA]">Approval Mode</span>
              <span className="font-medium text-[#F8FAFC]">
                {tournament.requires_approval ? 'Organizer Review' : 'Instant Lock'}
              </span>
            </div>
          </div>

          {userRegistration ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#7C3AED]/35 bg-[#7C3AED]/10 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C4B5FD]">
                    Your Entry Status
                  </span>
                  <Badge
                    variant={
                      userRegistration.status === 'approved'
                        ? 'success'
                        : userRegistration.status === 'rejected'
                          ? 'danger'
                          : userRegistration.status === 'cancelled'
                            ? 'default'
                            : 'warning'
                    }
                  >
                    {formatRegistrationStatusLabel(userRegistration.status)}
                  </Badge>
                </div>
                {userRegistration.team && (
                  <p className="text-sm font-medium text-[#F8FAFC]">
                    Team: {userRegistration.team.name} [{userRegistration.team.tag}]
                  </p>
                )}
                {userRegistration.rejection_reason && (
                  <p className="text-xs text-[#FCA5A5]">
                    Reason: {userRegistration.rejection_reason}
                  </p>
                )}
              </div>

              {canCancel && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmCancelOpen(true)}
                  className="w-full"
                >
                  <XCircle className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
                  Cancel Registration
                </Button>
              )}
            </div>
          ) : !isAuthenticated ? (
            <div className="space-y-3">
              <p className="text-sm text-[#A1A1AA]">
                Sign in with your E-SPORT X account to verify your game ID and register for this tournament.
              </p>
              <ButtonLink
                href={`/auth/login?next=/tournaments/${tournament.slug}`}
                variant="primary"
                className="w-full"
              >
                Sign In to Register
              </ButtonLink>
            </div>
          ) : isClosed ? (
            <div className="rounded-xl border border-white/10 bg-[#14141B] p-4 flex items-start gap-3">
              <Clock className="h-5 w-5 shrink-0 text-[#F59E0B]" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-[#F8FAFC]">
                  {isFull ? 'Tournament Full' : 'Registration Closed'}
                </p>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  {isFull
                    ? 'All available slots for this tournament have been claimed.'
                    : 'Entries are no longer open for this event.'}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              {tournament.registration_type === 'both' && (
                <Select
                  label="Registration Type"
                  value={entryMode}
                  onChange={(e) => setEntryMode(e.target.value as 'solo' | 'team')}
                >
                  <option value="solo">Solo Entry</option>
                  <option value="team">Team Entry</option>
                </Select>
              )}

              {entryMode === 'team' && (
                <>
                  {eligibleTeams.length === 0 ? (
                    <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4 text-xs text-[#FCD34D] space-y-2">
                      <div className="flex items-center gap-2 font-semibold">
                        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                        No Eligible Team Found
                      </div>
                      <p className="text-[#F8FAFC]/80">
                        You need to be captain or co-captain of a team with at least{' '}
                        {tournament.team_size} active members to enter.
                      </p>
                      <ButtonLink
                        href="/dashboard/teams"
                        variant="secondary"
                        size="sm"
                        className="w-full mt-2"
                      >
                        Manage Teams
                      </ButtonLink>
                    </div>
                  ) : (
                    <Select
                      label="Select Team"
                      value={selectedTeamId}
                      onChange={(e) => setSelectedTeamId(e.target.value)}
                      required
                    >
                      {eligibleTeams.map((opt) => (
                        <option key={opt.team.id} value={opt.team.id}>
                          {opt.team.name} [{opt.team.tag}] ({opt.memberCount} members)
                        </option>
                      ))}
                    </Select>
                  )}
                </>
              )}

              {formError && (
                <p role="alert" className="text-xs text-[#EF4444]">
                  {formError}
                </p>
              )}

              {(entryMode === 'solo' || eligibleTeams.length > 0) && (
                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  className="w-full"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {tournament.requires_approval
                    ? 'Submit Registration'
                    : 'Register Now'}
                </Button>
              )}
            </form>
          )}
        </Card>
      </aside>

      <ConfirmModal
        open={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancel}
        title="Cancel Tournament Registration?"
        description="Your team or solo slot will be released immediately. You may re-register before the deadline if capacity remains."
        confirmLabel="Confirm Cancellation"
        loading={cancelling}
      />
    </div>
  );
}
