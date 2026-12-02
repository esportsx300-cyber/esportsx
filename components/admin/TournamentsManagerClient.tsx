'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Edit3, Eye, Plus, Trash2, Trophy, Upload } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { GameOptionPicker } from '@/components/ui/GameOptionPicker';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { adminTournamentSchema } from '@/lib/validators/admin';
import {
  formatDate,
  formatFormatLabel,
  formatTournamentStatusLabel,
  slugify,
} from '@/lib/utils';
import type {
  Game,
  PrizeTier,
  RegistrationType,
  Tournament,
  TournamentFormat,
  TournamentStatus,
} from '@/types/database';

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 16);
}

export function TournamentsManagerClient({
  tournaments,
  games,
  canDelete,
}: {
  tournaments: Tournament[];
  games: Game[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Tournament | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [gameId, setGameId] = useState(games[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [format, setFormat] = useState<TournamentFormat>('single_elimination');
  const [registrationType, setRegistrationType] =
    useState<RegistrationType>('team');
  const [teamSize, setTeamSize] = useState('5');
  const [eligibility, setEligibility] = useState('');
  const [prizePool, setPrizePool] = useState('$1,000');
  const [prizeTiersText, setPrizeTiersText] = useState(
    '1st Place | $600\n2nd Place | $250\n3rd Place | $150'
  );
  const [regDeadline, setRegDeadline] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [maxSlots, setMaxSlots] = useState('32');
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [status, setStatus] = useState<TournamentStatus>('draft');
  const [isFeatured, setIsFeatured] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<{
    tournament: Tournament;
    mode: 'delete' | 'archive' | 'cancel';
  } | null>(null);
  const [acting, setActing] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setGameId(games[0]?.id ?? '');
    setDescription('');
    setRules('');
    setBannerUrl('');
    setFormat('single_elimination');
    setRegistrationType('team');
    setTeamSize(String(games[0]?.default_team_size ?? 4));
    setEligibility('');
    setPrizePool('$1,000');
    setPrizeTiersText('1st Place | $600\n2nd Place | $250\n3rd Place | $150');
    setRegDeadline('');
    setStartsAt('');
    setEndsAt('');
    setMaxSlots('32');
    setRequiresApproval(false);
    setStatus('draft');
    setIsFeatured(false);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (t: Tournament) => {
    setEditing(t);
    setTitle(t.title);
    setSlug(t.slug);
    setGameId(t.game_id);
    setDescription(t.description);
    setRules(t.rules);
    setBannerUrl(t.banner_url ?? '');
    setFormat(t.format);
    setRegistrationType(t.registration_type);
    setTeamSize(String(t.team_size));
    setEligibility(t.eligibility ?? '');
    setPrizePool(t.prize_pool);
    setPrizeTiersText(
      Array.isArray(t.prize_distribution) && t.prize_distribution.length > 0
        ? t.prize_distribution.map((p) => `${p.place} | ${p.reward}`).join('\n')
        : ''
    );
    setRegDeadline(toLocalDateTimeInput(t.registration_deadline));
    setStartsAt(toLocalDateTimeInput(t.starts_at));
    setEndsAt(toLocalDateTimeInput(t.ends_at));
    setMaxSlots(String(t.max_slots));
    setRequiresApproval(t.requires_approval);
    setStatus(t.status);
    setIsFeatured(t.is_featured);
    setErrors({});
    setModalOpen(true);
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `banner-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('tournament-banners')
        .upload(path, file, { upsert: true });
      if (error) {
        toast({ variant: 'error', title: 'Upload failed', description: error.message });
        return;
      }
      const {
        data: { publicUrl },
      } = supabase.storage.from('tournament-banners').getPublicUrl(path);
      setBannerUrl(publicUrl);
      toast({ variant: 'success', title: 'Banner uploaded to tournament-banners' });
    } finally {
      setUploading(false);
    }
  };

  const parsePrizeTiers = (raw: string): PrizeTier[] => {
    return raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [place, reward] = line.split('|').map((s) => s.trim());
        return { place: place || 'Tier', reward: reward || 'TBD' };
      });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = adminTournamentSchema.safeParse({
      title,
      slug: slug.trim() || slugify(title),
      game_id: gameId,
      description,
      rules,
      banner_url: bannerUrl || null,
      format,
      registration_type: registrationType,
      team_size: teamSize,
      eligibility: eligibility || null,
      prize_pool: prizePool,
      prize_distribution: parsePrizeTiers(prizeTiersText),
      registration_deadline: regDeadline,
      starts_at: startsAt,
      ends_at: endsAt,
      max_slots: maxSlots,
      requires_approval: requiresApproval,
      status,
      is_featured: isFeatured,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'form');
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/admin/tournaments/${editing.id}` : '/api/admin/tournaments',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Save failed',
          description: json.error,
        });
        return;
      }
      toast({
        variant: 'success',
        title: editing ? 'Tournament Updated' : 'Tournament Created',
      });
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmedAction = async () => {
    if (!confirmTarget) return;
    setActing(true);
    try {
      const { tournament, mode } = confirmTarget;
      const res =
        mode === 'delete'
          ? await fetch(`/api/admin/tournaments/${tournament.id}`, {
              method: 'DELETE',
            })
          : await fetch(`/api/admin/tournaments/${tournament.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                status: mode === 'archive' ? 'archived' : 'cancelled',
              }),
            });

      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Action failed',
          description: json.error,
        });
        setConfirmTarget(null);
        return;
      }
      toast({
        variant: 'info',
        title:
          mode === 'delete'
            ? 'Tournament Deleted'
            : mode === 'archive'
              ? 'Tournament Archived'
              : 'Tournament Cancelled',
      });
      setConfirmTarget(null);
      router.refresh();
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<Tournament>[] = [
    {
      key: 'title',
      header: 'Tournament',
      sortValue: (t) => t.title,
      render: (t) => (
        <div>
          <Link
            href={`/admin/tournaments/${t.id}`}
            className="font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
          >
            {t.title}
          </Link>
          <p className="text-xs text-[#A1A1AA]">
            {t.game?.name ?? 'Title'} • {formatFormatLabel(t.format)}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (t) => t.status,
      render: (t) => (
        <Badge
          variant={
            t.status === 'live'
              ? 'success'
              : t.status === 'published'
                ? 'purple'
                : t.status === 'cancelled'
                  ? 'danger'
                  : 'default'
          }
        >
          {formatTournamentStatusLabel(t.status)}
        </Badge>
      ),
    },
    {
      key: 'slots',
      header: 'Slots',
      align: 'right',
      sortValue: (t) => t.filled_slots ?? 0,
      render: (t) => (
        <span className="tabular-nums">
          {t.filled_slots ?? 0} / {t.max_slots}
        </span>
      ),
    },
    {
      key: 'starts',
      header: 'Starts',
      sortValue: (t) => t.starts_at,
      render: (t) => (
        <span className="text-xs text-[#A1A1AA] tabular-nums">
          {formatDate(t.starts_at)}
        </span>
      ),
    },
    {
      key: 'prize',
      header: 'Prize',
      sortValue: (t) => t.prize_pool,
      render: (t) => (
        <span className="font-semibold text-[#F59E0B] tabular-nums">
          {t.prize_pool}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="inline-flex items-center gap-1.5">
          <Link
            href={`/admin/tournaments/${t.id}`}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#7C3AED]/15 px-2.5 py-1 text-xs font-semibold text-[#C4B5FD] hover:bg-[#7C3AED]/25"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Manage
          </Link>
          <Button size="sm" variant="secondary" onClick={() => openEdit(t)}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          {t.status !== 'archived' && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmTarget({ tournament: t, mode: 'archive' })}
            >
              Archive
            </Button>
          )}
          {canDelete && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmTarget({ tournament: t, mode: 'delete' })}
              aria-label={`Delete ${t.title}`}
            >
              <Trash2 className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label-tracked text-[#3B82F6]">Event Operations</p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            Tournaments Management
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Configure brackets, slot limits, registration approvals, and full competitive lifecycle controls.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Tournament
        </Button>
      </div>

      <DataTable
        data={tournaments}
        columns={columns}
        rowKey={(t) => t.id}
        searchPlaceholder="Search tournament title or game..."
        searchValue={(t) => `${t.title} ${t.slug} ${t.game?.name ?? ''}`}
        filterLabel="Lifecycle Status"
        filterOptions={[
          { value: 'draft', label: 'Draft' },
          { value: 'published', label: 'Open / Published' },
          { value: 'closed', label: 'Closed' },
          { value: 'live', label: 'Live' },
          { value: 'completed', label: 'Completed' },
          { value: 'archived', label: 'Archived' },
          { value: 'cancelled', label: 'Cancelled' },
        ]}
        filterValue={(t) => t.status}
        emptyIcon={<Trophy className="h-6 w-6" aria-hidden="true" />}
        emptyTitle="No tournaments found"
        caption="Tournaments management table"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit: ${editing.title}` : 'Create Tournament'}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Tournament Title"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
              error={errors.title}
            />
            <Input
              label="URL Slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              error={errors.slug}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <GameOptionPicker
              label="Game Title"
              games={games}
              value={gameId}
              onChange={setGameId}
              valueMode="id"
              requiredMark
              error={errors.game_id}
            />

            <Select
              label="Bracket Format"
              value={format}
              onChange={(e) => setFormat(e.target.value as TournamentFormat)}
            >
              <option value="single_elimination">Single Elimination</option>
              <option value="double_elimination">Double Elimination</option>
              <option value="round_robin">Round Robin</option>
              <option value="swiss">Swiss</option>
              <option value="points">Points / Battle Royale</option>
            </Select>

            <Select
              label="Lifecycle Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TournamentStatus)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published (Open)</option>
              <option value="closed">Closed</option>
              <option value="live">Live</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Select
              label="Registration Type"
              value={registrationType}
              onChange={(e) =>
                setRegistrationType(e.target.value as RegistrationType)
              }
            >
              <option value="team">Team</option>
              <option value="solo">Solo</option>
              <option value="both">Both</option>
            </Select>

            <Input
              label="Roster Size"
              type="number"
              min={1}
              max={20}
              required
              value={teamSize}
              onChange={(e) => setTeamSize(e.target.value)}
              error={errors.team_size}
            />

            <Input
              label="Max Slots"
              type="number"
              min={2}
              max={512}
              required
              value={maxSlots}
              onChange={(e) => setMaxSlots(e.target.value)}
              error={errors.max_slots}
            />

            <Input
              label="Total Prize Pool"
              required
              value={prizePool}
              onChange={(e) => setPrizePool(e.target.value)}
              error={errors.prize_pool}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Registration Deadline (UTC)"
              type="datetime-local"
              required
              value={regDeadline}
              onChange={(e) => setRegDeadline(e.target.value)}
              error={errors.registration_deadline}
            />
            <Input
              label="Starts At (UTC)"
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              error={errors.starts_at}
            />
            <Input
              label="Ends At (UTC)"
              type="datetime-local"
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              error={errors.ends_at}
            />
          </div>

          <Input
            label="Eligibility Summary"
            value={eligibility}
            onChange={(e) => setEligibility(e.target.value)}
            placeholder="Active account with verified in-game ID..."
          />

          <Textarea
            label="Description (Markdown)"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
          />

          <Textarea
            label="Official Ruleset (Markdown)"
            required
            rows={4}
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            error={errors.rules}
          />

          <Textarea
            label="Prize Distribution (Place | Reward per line)"
            rows={3}
            value={prizeTiersText}
            onChange={(e) => setPrizeTiersText(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] items-end">
            <Input
              label="Banner Image URL"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="/images/games/default-tournament.svg"
            />
            <label className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-[#14141B] px-4 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer">
              <Upload className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
              {uploading ? 'Uploading...' : 'Upload Banner'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleBannerUpload}
                disabled={uploading}
                className="visually-hidden"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={requiresApproval}
                onChange={(e) => setRequiresApproval(e.target.checked)}
                className="h-4 w-4 accent-[#7C3AED]"
              />
              Require Admin Approval for Registrations
            </label>
            <label className="flex items-center gap-2 text-sm text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#3B82F6]"
              />
              Featured on Homepage
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editing ? 'Update Tournament' : 'Create Tournament'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmedAction}
        title={
          confirmTarget?.mode === 'delete'
            ? 'Delete Tournament?'
            : confirmTarget?.mode === 'archive'
              ? 'Archive Tournament?'
              : 'Cancel Tournament?'
        }
        description={`Confirm ${confirmTarget?.mode ?? ''} for "${confirmTarget?.tournament.title ?? ''}". This action is recorded in the Admin Audit Log.`}
        confirmLabel={`Confirm ${confirmTarget?.mode ?? ''}`}
        loading={acting}
      />
    </div>
  );
}
