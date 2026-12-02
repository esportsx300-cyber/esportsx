'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightLeft,
  Check,
  ExternalLink,
  LogOut,
  Plus,
  Send,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { GameOptionPicker } from '@/components/ui/GameOptionPicker';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { SafeImage } from '@/components/ui/SafeImage';
import { useToast } from '@/components/ui/Toast';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { createTeamSchema } from '@/lib/validators/teams';
import type { PlayerTeamEntry } from '@/lib/data/player';
import type { Game, TeamInvitation } from '@/types/database';

export function TeamManagerClient({
  currentUserId,
  teams,
  incomingInvites,
  outgoingInvites,
  games,
}: {
  currentUserId: string;
  teams: PlayerTeamEntry[];
  incomingInvites: TeamInvitation[];
  outgoingInvites: TeamInvitation[];
  games: Game[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  // Create team modal
  const [createOpen, setCreateOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [primaryGameId, setPrimaryGameId] = useState(games[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  // Per-team invite state
  const [inviteIdent, setInviteIdent] = useState<Record<string, string>>({});
  const [inviteRole, setInviteRole] = useState<Record<string, string>>({});
  const [invitingTeamId, setInvitingTeamId] = useState<string | null>(null);

  // Logo upload
  const [uploadingTeamId, setUploadingTeamId] = useState<string | null>(null);

  // Ownership transfer modal
  const [transferTeam, setTransferTeam] = useState<PlayerTeamEntry | null>(null);
  const [newCaptainId, setNewCaptainId] = useState('');
  const [transferring, setTransferring] = useState(false);

  // Delete / Leave confirmation modals
  const [deleteTeamTarget, setDeleteTeamTarget] = useState<PlayerTeamEntry | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [leaveTeamTarget, setLeaveTeamTarget] = useState<PlayerTeamEntry | null>(
    null
  );
  const [leaving, setLeaving] = useState(false);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateErrors({});

    const parsed = createTeamSchema.safeParse({
      name: teamName,
      tag: teamTag.toUpperCase(),
      primary_game_id: primaryGameId || null,
      description: description || null,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'form');
        if (!next[k]) next[k] = issue.message;
      }
      setCreateErrors(next);
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Could not create team',
          description: json.error || 'Please check team name and tag.',
        });
        return;
      }

      toast({
        variant: 'success',
        title: 'Team Created',
        description: `${parsed.data.name} [${parsed.data.tag}] is ready.`,
      });
      setCreateOpen(false);
      setTeamName('');
      setTeamTag('');
      setDescription('');
      router.refresh();
    } finally {
      setCreating(false);
    }
  };

  const handleLogoUpload = async (
    teamId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast({
        variant: 'error',
        title: 'Unsupported format',
        description: 'Use PNG, JPEG, or WebP under 2MB.',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({
        variant: 'error',
        title: 'File too large',
        description: 'Logo must be 2MB or smaller.',
      });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setUploadingTeamId(teamId);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `${teamId}/logo-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('team-logos')
        .upload(path, file, { upsert: true });

      if (uploadErr) {
        toast({
          variant: 'error',
          title: 'Upload failed',
          description: uploadErr.message,
        });
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('team-logos').getPublicUrl(path);

      const res = await fetch(`/api/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logo_url: publicUrl }),
      });

      if (!res.ok) {
        toast({ variant: 'error', title: 'Could not attach team logo' });
        return;
      }

      toast({ variant: 'success', title: 'Team logo updated' });
      router.refresh();
    } finally {
      setUploadingTeamId(null);
    }
  };

  const handleInviteSubmit = async (teamId: string, e: React.FormEvent) => {
    e.preventDefault();
    const identifier = (inviteIdent[teamId] ?? '').trim();
    const proposed_role = (inviteRole[teamId] ?? 'member') as
      | 'co_captain'
      | 'member'
      | 'substitute';

    if (!identifier) return;
    setInvitingTeamId(teamId);
    try {
      const res = await fetch(`/api/teams/${teamId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, proposed_role }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Invitation failed',
          description: json.error || 'Could not send invite.',
        });
        return;
      }
      setInviteIdent((prev) => ({ ...prev, [teamId]: '' }));
      toast({
        variant: 'success',
        title: 'Invitation Sent',
        description: `Sent roster invite to ${identifier}.`,
      });
      router.refresh();
    } finally {
      setInvitingTeamId(null);
    }
  };

  const handleRespondInvite = async (invitationId: string, accept: boolean) => {
    const res = await fetch(`/api/teams/invitations/${invitationId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accept }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast({
        variant: 'error',
        title: 'Action failed',
        description: json.error || 'Could not process invitation.',
      });
      return;
    }
    toast({
      variant: accept ? 'success' : 'info',
      title: accept ? 'Joined Team' : 'Invitation Declined',
    });
    router.refresh();
  };

  const handleRoleChange = async (
    teamId: string,
    userId: string,
    role: 'co_captain' | 'member' | 'substitute'
  ) => {
    const res = await fetch(`/api/teams/${teamId}/members`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast({
        variant: 'error',
        title: 'Role update failed',
        description: json.error,
      });
      return;
    }
    toast({ variant: 'success', title: 'Member role updated' });
    router.refresh();
  };

  const handleRemoveMember = async (teamId: string, userId: string) => {
    const res = await fetch(
      `/api/teams/${teamId}/members?userId=${encodeURIComponent(userId)}`,
      { method: 'DELETE' }
    );
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast({
        variant: 'error',
        title: 'Could not remove member',
        description: json.error,
      });
      return;
    }
    toast({ variant: 'info', title: 'Member removed from roster' });
    router.refresh();
  };

  const handleTransferOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTeam || !newCaptainId) return;
    setTransferring(true);
    try {
      const res = await fetch(`/api/teams/${transferTeam.team.id}/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newCaptainId }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Transfer failed',
          description: json.error,
        });
        return;
      }
      toast({
        variant: 'success',
        title: 'Ownership Transferred',
        description: 'New team captain assigned.',
      });
      setTransferTeam(null);
      setNewCaptainId('');
      router.refresh();
    } finally {
      setTransferring(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!deleteTeamTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/teams/${deleteTeamTarget.team.id}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Deletion blocked',
          description: json.error || 'Team could not be deleted.',
        });
        setDeleteTeamTarget(null);
        return;
      }
      toast({ variant: 'info', title: 'Team deleted' });
      setDeleteTeamTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const handleLeaveTeam = async () => {
    if (!leaveTeamTarget) return;
    setLeaving(true);
    try {
      const res = await fetch(`/api/teams/${leaveTeamTarget.team.id}/members`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Cannot leave team',
          description: json.error,
        });
        setLeaveTeamTarget(null);
        return;
      }
      toast({ variant: 'info', title: 'Left team' });
      setLeaveTeamTarget(null);
      router.refresh();
    } finally {
      setLeaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label-tracked text-[#C4B5FD]">Squad Operations</p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            Teams & Rosters
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Create competitive squads, invite players by username or gamer tag, and manage roster permissions.
          </p>
        </div>

        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Team
        </Button>
      </div>

      {/* Incoming Invitations */}
      {incomingInvites.length > 0 && (
        <Card className="border-[#3B82F6]/35 bg-[#1B1B24] space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
            Incoming Team Invitations
          </h2>
          <ul className="space-y-3">
            {incomingInvites.map((inv) => (
              <li
                key={inv.id}
                className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#14141B] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-[#F8FAFC]">
                    {inv.team?.name} [{inv.team?.tag}]
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    Invited by @{inv.inviter?.username ?? 'captain'} as{' '}
                    <span className="text-[#C4B5FD]">
                      {inv.proposed_role.replace('_', '-')}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => void handleRespondInvite(inv.id, true)}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleRespondInvite(inv.id, false)}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Decline
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Teams List */}
      {teams.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title="You are not on any teams yet"
          description="Create your own squad or wait for a captain to invite your username or gamer tag."
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Your First Team
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {teams.map((entry) => {
            const { team, membership, roster } = entry;
            const isCaptain = membership.role === 'captain';
            const isLeader = isCaptain || membership.role === 'co_captain';
            const teamOutgoing = outgoingInvites.filter(
              (inv) => inv.team_id === team.id
            );
            const nonCaptainMembers = roster.filter(
              (m) => m.user_id !== currentUserId
            );

            return (
              <Card key={team.id} padding="lg" className="space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#14141B] flex items-center justify-center">
                      {team.logo_url ? (
                        <SafeImage
                          src={team.logo_url}
                          fallbackSrc="/brand/esportx-mark.svg"
                          alt={`${team.name} logo`}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="font-display text-lg font-bold text-[#C4B5FD]">
                          {team.tag}
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                          {team.name}
                        </h2>
                        <Badge variant="purple">[{team.tag}]</Badge>
                        {team.primary_game && (
                          <Badge variant="blue" className="gap-1.5">
                            <GameSymbol slug={team.primary_game.slug} className="h-3.5 w-3.5" />
                            {team.primary_game.name}
                          </Badge>
                        )}
                      </div>
                      {team.description && (
                        <p className="mt-1.5 text-sm text-[#A1A1AA]">
                          {team.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                        <Link
                          href={`/teams/${team.slug}`}
                          className="inline-flex items-center gap-1 font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
                        >
                          Public Team Page{' '}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                        {isCaptain && (
                          <label className="inline-flex items-center gap-1 font-medium text-[#93C5FD] hover:text-[#F8FAFC] cursor-pointer">
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {uploadingTeamId === team.id
                                ? 'Uploading...'
                                : 'Upload Logo'}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={(e) => void handleLogoUpload(team.id, e)}
                              disabled={uploadingTeamId === team.id}
                              className="visually-hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isCaptain && nonCaptainMembers.length > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setTransferTeam(entry);
                          setNewCaptainId(nonCaptainMembers[0]?.user_id ?? '');
                        }}
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Transfer Captain
                      </Button>
                    )}

                    {isCaptain ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteTeamTarget(entry)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                        Delete Team
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setLeaveTeamTarget(entry)}
                      >
                        <LogOut className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
                        Leave Team
                      </Button>
                    )}
                  </div>
                </div>

                {/* Roster */}
                <div className="space-y-3">
                  <h3 className="label-tracked text-[#A1A1AA]">
                    Active Roster ({roster.length})
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {roster.map((member) => {
                      const isSelf = member.user_id === currentUserId;
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#14141B] p-3.5"
                        >
                          <div className="min-w-0">
                            <Link
                              href={`/players/${member.profile?.username ?? ''}`}
                              className="block truncate text-sm font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                            >
                              {member.profile?.gamer_tag ||
                                member.profile?.username ||
                                'Player'}
                              {isSelf && (
                                <span className="ml-1.5 text-xs text-[#A1A1AA]">
                                  (You)
                                </span>
                              )}
                            </Link>
                            <p className="text-xs text-[#A1A1AA]">
                              @{member.profile?.username ?? 'player'}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {isCaptain && member.role !== 'captain' ? (
                              <select
                                aria-label={`Role for ${member.profile?.username ?? 'member'}`}
                                value={member.role}
                                onChange={(e) =>
                                  void handleRoleChange(
                                    team.id,
                                    member.user_id,
                                    e.target.value as
                                      | 'co_captain'
                                      | 'member'
                                      | 'substitute'
                                  )
                                }
                                className="rounded-lg border border-white/10 bg-[#1B1B24] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
                              >
                                <option value="co_captain">Co-Captain</option>
                                <option value="member">Member</option>
                                <option value="substitute">Substitute</option>
                              </select>
                            ) : (
                              <Badge
                                variant={
                                  member.role === 'captain'
                                    ? 'purple'
                                    : member.role === 'co_captain'
                                      ? 'blue'
                                      : 'default'
                                }
                              >
                                {member.role.replace('_', '-')}
                              </Badge>
                            )}

                            {isLeader &&
                              !isSelf &&
                              member.role !== 'captain' &&
                              !(
                                membership.role === 'co_captain' &&
                                member.role === 'co_captain'
                              ) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleRemoveMember(team.id, member.user_id)
                                  }
                                  aria-label={`Remove ${member.profile?.username ?? 'member'}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#FCA5A5] hover:bg-[#EF4444]/15"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Invite Form for Captains / Co-Captains */}
                {isLeader && (
                  <div className="border-t border-white/[0.06] pt-5 space-y-4">
                    <form
                      onSubmit={(e) => void handleInviteSubmit(team.id, e)}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_170px_auto] sm:items-end"
                    >
                      <Input
                        label="Invite Player (Username or Gamer Tag)"
                        placeholder="e.g. vortex_x"
                        value={inviteIdent[team.id] ?? ''}
                        onChange={(e) =>
                          setInviteIdent((prev) => ({
                            ...prev,
                            [team.id]: e.target.value,
                          }))
                        }
                        required
                      />
                      <Select
                        label="Proposed Role"
                        value={inviteRole[team.id] ?? 'member'}
                        onChange={(e) =>
                          setInviteRole((prev) => ({
                            ...prev,
                            [team.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="member">Member</option>
                        <option value="co_captain">Co-Captain</option>
                        <option value="substitute">Substitute</option>
                      </Select>
                      <Button
                        type="submit"
                        variant="primary"
                        loading={invitingTeamId === team.id}
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        Send Invite
                      </Button>
                    </form>

                    {teamOutgoing.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                        <span>Pending invites:</span>
                        {teamOutgoing.map((inv) => (
                          <Badge key={inv.id} variant="warning">
                            @{inv.invited_user?.username ?? 'player'} ({inv.proposed_role.replace('_', '-')})
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Team Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Competitive Team"
        description="You will be assigned automatically as team captain."
      >
        <form onSubmit={handleCreateTeam} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Team Name"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              error={createErrors.name}
              placeholder="Apex Vanguard"
              wrapperClassName="sm:col-span-2"
            />
            <Input
              label="Tag (2-8 chars)"
              required
              value={teamTag}
              onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
              error={createErrors.tag}
              placeholder="APXV"
            />
          </div>

          <GameOptionPicker
            label="Primary Title"
            games={games}
            value={primaryGameId}
            onChange={setPrimaryGameId}
            valueMode="id"
            allOption={{
              value: '',
              label: 'Multi-Title / Unspecified',
              subtitle: 'Compete across any supported arena',
            }}
          />

          <Textarea
            label="Team Description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Competitive goals, region, and schedule..."
          />

          <div className="pt-2 flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creating}>
              <Shield className="h-4 w-4" aria-hidden="true" />
              Create Team
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Ownership Modal */}
      <Modal
        open={Boolean(transferTeam)}
        onClose={() => setTransferTeam(null)}
        title="Transfer Team Ownership"
        description="Select an active roster member to become the new team captain. You will transition to Co-Captain."
      >
        {transferTeam && (
          <form onSubmit={handleTransferOwnership} className="space-y-5">
            <Select
              label="New Captain"
              value={newCaptainId}
              onChange={(e) => setNewCaptainId(e.target.value)}
              required
            >
              {transferTeam.roster
                .filter((m) => m.user_id !== currentUserId)
                .map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.gamer_tag || m.profile?.username} (@
                    {m.profile?.username})
                  </option>
                ))}
            </Select>
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setTransferTeam(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={transferring}>
                Confirm Transfer
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTeamTarget)}
        onClose={() => setDeleteTeamTarget(null)}
        onConfirm={handleDeleteTeam}
        title="Delete Team?"
        description={`Deleting "${deleteTeamTarget?.team.name ?? ''}" removes the squad roster permanently. Teams with active pending or approved tournament registrations cannot be deleted.`}
        confirmLabel="Delete Team"
        loading={deleting}
      />

      <ConfirmModal
        open={Boolean(leaveTeamTarget)}
        onClose={() => setLeaveTeamTarget(null)}
        onConfirm={handleLeaveTeam}
        title="Leave Team?"
        description={`Are you sure you want to leave "${leaveTeamTarget?.team.name ?? ''}"? You will need a new invitation to rejoin.`}
        confirmLabel="Leave Team"
        loading={leaving}
      />
    </div>
  );
}
