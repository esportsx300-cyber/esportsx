'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, Gamepad2, Plus, Trash2, Upload } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { Input, Textarea } from '@/components/ui/Input';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { SafeImage } from '@/components/ui/SafeImage';
import { useToast } from '@/components/ui/Toast';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { adminGameSchema } from '@/lib/validators/admin';
import { formatFormatLabel, getFallbackGameCover, slugify } from '@/lib/utils';
import type { Game, TournamentFormat } from '@/types/database';

const ALL_FORMATS: TournamentFormat[] = [
  'single_elimination',
  'double_elimination',
  'round_robin',
  'swiss',
  'points',
];

export function GamesManagerClient({ games }: { games: Game[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Game | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [genre, setGenre] = useState('');
  const [description, setDescription] = useState('');
  const [gameInfo, setGameInfo] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [defaultTeamSize, setDefaultTeamSize] = useState('4');
  const [supportedFormats, setSupportedFormats] = useState<TournamentFormat[]>([
    'single_elimination',
  ]);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('0');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Game | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setShortCode('');
    setGenre('');
    setDescription('');
    setGameInfo('');
    setCoverUrl('');
    setDefaultTeamSize('4');
    setSupportedFormats(['single_elimination']);
    setIsActive(true);
    setSortOrder('0');
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (game: Game) => {
    setEditing(game);
    setName(game.name);
    setSlug(game.slug);
    setShortCode(game.short_code);
    setGenre(game.genre);
    setDescription(game.description);
    setGameInfo(game.game_info ?? '');
    setCoverUrl(game.cover_url ?? '');
    setDefaultTeamSize(String(game.default_team_size));
    setSupportedFormats(game.supported_formats);
    setIsActive(game.is_active);
    setSortOrder(String(game.sort_order));
    setErrors({});
    setModalOpen(true);
  };

  const toggleFormat = (fmt: TournamentFormat) => {
    setSupportedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
    );
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `${slug || slugify(name) || 'game'}/cover-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('game-assets')
        .upload(path, file, { upsert: true });
      if (error) {
        toast({ variant: 'error', title: 'Upload failed', description: error.message });
        return;
      }
      const {
        data: { publicUrl },
      } = supabase.storage.from('game-assets').getPublicUrl(path);
      setCoverUrl(publicUrl);
      toast({ variant: 'success', title: 'Cover uploaded to game-assets' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = adminGameSchema.safeParse({
      name,
      slug: slug.trim() || slugify(name),
      short_code: shortCode,
      genre,
      description,
      game_info: gameInfo || null,
      cover_url: coverUrl || null,
      icon_url: coverUrl || null,
      default_team_size: defaultTeamSize,
      supported_formats: supportedFormats,
      is_active: isActive,
      sort_order: sortOrder,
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
        editing ? `/api/admin/games/${editing.id}` : '/api/admin/games',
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
          description: json.error || 'Could not save game.',
        });
        return;
      }

      toast({
        variant: 'success',
        title: editing ? 'Game Updated' : 'Game Added',
      });
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/games/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Cannot delete game',
          description: json.error,
        });
        setDeleteTarget(null);
        return;
      }
      toast({ variant: 'info', title: 'Game deleted' });
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataTableColumn<Game>[] = [
    {
      key: 'name',
      header: 'Game',
      sortValue: (g) => g.name,
      render: (g) => (
        <div className="flex items-center gap-3">
          <span className="relative h-8 w-12 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#09090D]">
            <SafeImage
              src={g.cover_url || getFallbackGameCover(g.slug)}
              fallbackSrc={getFallbackGameCover(g.slug)}
              alt={g.name}
              fill
              sizes="48px"
              className="object-cover"
            />
          </span>
          <div>
            <p className="font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <GameSymbol slug={g.slug} className="h-3.5 w-3.5" />
              <span>{g.name}</span>
            </p>
            <p className="text-xs text-[#A1A1AA]">
              /{g.slug} • {g.short_code}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'genre',
      header: 'Genre',
      sortValue: (g) => g.genre,
      render: (g) => <span className="text-[#A1A1AA]">{g.genre}</span>,
    },
    {
      key: 'team_size',
      header: 'Default Roster',
      align: 'right',
      sortValue: (g) => g.default_team_size,
      render: (g) => <span className="tabular-nums">{g.default_team_size}P</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (g) => (g.is_active ? 'active' : 'disabled'),
      render: (g) => (
        <Badge variant={g.is_active ? 'success' : 'default'}>
          {g.is_active ? 'Active' : 'Disabled'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (g) => (
        <div className="inline-flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => openEdit(g)}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setDeleteTarget(g)}
            aria-label={`Delete ${g.name}`}
          >
            <Trash2 className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label-tracked text-[#3B82F6]">Catalog Management</p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            Games Directory
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Add competitive titles, manage default team sizes and formats, and upload cover assets.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Game
        </Button>
      </div>

      <DataTable
        data={games}
        columns={columns}
        rowKey={(g) => g.id}
        searchPlaceholder="Search game name or genre..."
        searchValue={(g) => `${g.name} ${g.genre} ${g.short_code}`}
        filterLabel="Catalog Status"
        filterOptions={[
          { value: 'active', label: 'Active' },
          { value: 'disabled', label: 'Disabled' },
        ]}
        filterValue={(g) => (g.is_active ? 'active' : 'disabled')}
        emptyIcon={<Gamepad2 className="h-6 w-6" aria-hidden="true" />}
        emptyTitle="No games in catalog"
        caption="Games management table"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add New Game'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Game Name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
              error={errors.name}
            />
            <Input
              label="Slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              error={errors.slug}
            />
            <Input
              label="Short Code"
              required
              value={shortCode}
              onChange={(e) => setShortCode(e.target.value.toUpperCase())}
              error={errors.short_code}
              placeholder="VAL"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Genre"
              required
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              error={errors.genre}
              placeholder="Tactical 5v5"
            />
            <Input
              label="Default Team Size"
              type="number"
              min={1}
              max={20}
              required
              value={defaultTeamSize}
              onChange={(e) => setDefaultTeamSize(e.target.value)}
              error={errors.default_team_size}
            />
            <Input
              label="Sort Order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </div>

          <Textarea
            label="Short Description"
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
          />

          <Textarea
            label="Competitive Overview & General Rules (Markdown)"
            rows={4}
            value={gameInfo}
            onChange={(e) => setGameInfo(e.target.value)}
          />

          <div className="space-y-2">
            <span className="text-sm font-medium text-[#F8FAFC] block">
              Supported Formats
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_FORMATS.map((fmt) => {
                const selected = supportedFormats.includes(fmt);
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFormat(fmt)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      selected
                        ? 'border-[#7C3AED] bg-[#7C3AED]/20 text-[#F8FAFC]'
                        : 'border-white/10 bg-[#14141B] text-[#A1A1AA]'
                    }`}
                  >
                    {formatFormatLabel(fmt)}
                  </button>
                );
              })}
            </div>
            {errors.supported_formats && (
              <p className="text-xs text-[#EF4444]">{errors.supported_formats}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] items-end">
            <Input
              label="Cover Image URL"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="/images/games/default-game.svg"
            />
            <label className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-[#14141B] px-4 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer">
              <Upload className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
              {uploading ? 'Uploading...' : 'Upload Asset'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleCoverUpload}
                disabled={uploading}
                className="visually-hidden"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#F8FAFC] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#7C3AED]"
            />
            Active in Public Games Directory
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editing ? 'Save Changes' : 'Create Game'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Game?"
        description={`Delete "${deleteTarget?.name ?? ''}"? Games with existing tournaments cannot be deleted and should be disabled instead.`}
        confirmLabel="Delete Game"
        loading={deleting}
      />
    </div>
  );
}
