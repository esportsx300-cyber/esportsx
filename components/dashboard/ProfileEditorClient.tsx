'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Gamepad2, Plus, Save, Trash2, Upload } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { GameOptionPicker } from '@/components/ui/GameOptionPicker';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { useToast } from '@/components/ui/Toast';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { getFallbackGameCover } from '@/lib/utils';
import {
  playerGameIdSchema,
  profileUpdateSchema,
} from '@/lib/validators/profile';
import type { Game, PlayerGameId, Profile } from '@/types/database';

export function ProfileEditorClient({
  profile,
  games,
  initialGameIds,
}: {
  profile: Profile;
  games: Game[];
  initialGameIds: PlayerGameId[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [username, setUsername] = useState(profile.username);
  const [fullName, setFullName] = useState(profile.full_name ?? '');
  const [gamerTag, setGamerTag] = useState(profile.gamer_tag ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');
  const [favoriteGames, setFavoriteGames] = useState<string[]>(
    profile.favorite_games ?? []
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Game IDs state
  const [gameIds, setGameIds] = useState<PlayerGameId[]>(initialGameIds);
  const [selectedGameId, setSelectedGameId] = useState(games[0]?.id ?? '');
  const [inGameName, setInGameName] = useState('');
  const [inGameId, setInGameId] = useState('');
  const [region, setRegion] = useState('');
  const [savingGameId, setSavingGameId] = useState(false);

  const toggleFavoriteGame = (gameName: string) => {
    setFavoriteGames((prev) =>
      prev.includes(gameName)
        ? prev.filter((g) => g !== gameName)
        : [...prev, gameName]
    );
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast({
        variant: 'error',
        title: 'Unsupported file type',
        description: 'Please upload a PNG, JPEG, or WebP image.',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({
        variant: 'error',
        title: 'File too large',
        description: 'Avatar images must be 2 MB or smaller.',
      });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setUploadingAvatar(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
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
      } = supabase.storage.from('avatars').getPublicUrl(path);

      setAvatarUrl(publicUrl);
      toast({
        variant: 'success',
        title: 'Avatar Uploaded',
        description: 'Click Save Profile to publish your new avatar.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = profileUpdateSchema.safeParse({
      username,
      full_name: fullName || null,
      gamer_tag: gamerTag,
      bio: bio || null,
      avatar_url: avatarUrl || null,
      favorite_games: favoriteGames,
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

    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Update failed',
          description: json.error || 'Unable to save profile.',
        });
        return;
      }

      toast({
        variant: 'success',
        title: 'Profile Saved',
        description: 'Your competitive profile has been updated.',
      });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveGameId = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = playerGameIdSchema.safeParse({
      game_id: selectedGameId,
      in_game_name: inGameName,
      in_game_id: inGameId,
      region: region || null,
    });

    if (!parsed.success) {
      toast({
        variant: 'error',
        title: 'Invalid Game ID',
        description: parsed.error.issues[0]?.message || 'Check all fields.',
      });
      return;
    }

    setSavingGameId(true);
    try {
      const res = await fetch('/api/profile/game-ids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        error?: string;
        gameIdRecord?: PlayerGameId;
      };
      if (!res.ok || !json.gameIdRecord) {
        toast({
          variant: 'error',
          title: 'Save failed',
          description: json.error || 'Could not save game ID.',
        });
        return;
      }

      const saved = json.gameIdRecord;
      setGameIds((prev) => {
        const without = prev.filter((item) => item.game_id !== saved.game_id);
        return [...without, saved];
      });
      setInGameName('');
      setInGameId('');
      setRegion('');
      toast({
        variant: 'success',
        title: 'Game ID Linked',
        description: `${saved.game?.name ?? 'Game'} identifier saved.`,
      });
      router.refresh();
    } finally {
      setSavingGameId(false);
    }
  };

  const handleDeleteGameId = async (id: string) => {
    const res = await fetch(`/api/profile/game-ids?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setGameIds((prev) => prev.filter((item) => item.id !== id));
      toast({ variant: 'info', title: 'Game ID removed' });
      router.refresh();
    }
  };

  return (
    <div className="space-y-8">
      <Card padding="lg">
        <form onSubmit={handleProfileSave} noValidate className="space-y-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#14141B] flex items-center justify-center">
              {avatarUrl ? (
                <SafeImage
                  src={avatarUrl}
                  fallbackSrc="/brand/esportx-mark.svg"
                  alt="Your avatar preview"
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <span className="font-display text-2xl font-bold text-[#C4B5FD]">
                  {(gamerTag || username).slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="avatar-upload"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#14141B] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#7C3AED]/60 cursor-pointer"
              >
                <Upload className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
                {uploadingAvatar ? 'Uploading...' : 'Upload Avatar (PNG/JPEG/WebP, max 2MB)'}
              </label>
              <input
                id="avatar-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
                className="visually-hidden"
              />
              <p className="text-xs text-[#A1A1AA]">
                Stored securely in Supabase Storage under your user folder.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input
              label="Username"
              name="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              error={errors.username}
              hint="Public profile handle: /players/username"
            />
            <Input
              label="Gamer Tag"
              name="gamerTag"
              required
              value={gamerTag}
              onChange={(e) => setGamerTag(e.target.value)}
              error={errors.gamer_tag}
              hint="Primary competitive alias"
            />
          </div>

          <Input
            label="Full Name"
            name="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.full_name}
          />

          <Textarea
            label="Competitive Bio"
            name="bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            error={errors.bio}
            placeholder="Role, preferred competitive modes, and tournament history..."
          />

          {games.length > 0 && (
            <fieldset className="space-y-2.5">
              <legend className="text-sm font-medium text-[#F8FAFC]">
                Favorite Titles
              </legend>
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
                {games.map((g) => {
                  const selected = favoriteGames.includes(g.name);
                  const cover = g.cover_url || g.icon_url || getFallbackGameCover(g.slug);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleFavoriteGame(g.name)}
                      className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border pr-3.5 pl-1.5 py-1.5 text-xs font-semibold transition-all ${
                        selected
                          ? 'border-[#7C3AED] bg-[#7C3AED]/20 text-[#F8FAFC] shadow-[0_0_16px_rgba(124,58,237,0.22)]'
                          : 'border-white/10 bg-[#14141B] text-[#A1A1AA] hover:border-white/25 hover:text-[#F8FAFC]'
                      }`}
                    >
                      <span className="relative h-7 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#09090D]">
                        <SafeImage
                          src={cover}
                          fallbackSrc={getFallbackGameCover(g.slug)}
                          alt={g.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </span>
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <GameSymbol slug={g.slug} className="h-3.5 w-3.5" />
                        <span className="truncate">{g.name}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="pt-2">
            <Button type="submit" variant="primary" loading={savingProfile}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Per-Game IDs */}
      <Card padding="lg" className="space-y-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
            Per-Game Competitive IDs
          </h2>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Link your official in-game handle and numeric UID for each title you compete in.
          </p>
        </div>

        {gameIds.length > 0 && (
          <ul className="space-y-2.5">
            {gameIds.map((gid) => (
              <li
                key={gid.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#14141B] px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="relative h-8 w-12 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#09090D]">
                    <SafeImage
                      src={gid.game?.cover_url || getFallbackGameCover(gid.game?.slug)}
                      fallbackSrc={getFallbackGameCover(gid.game?.slug)}
                      alt={gid.game?.name ?? 'Game'}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                      <GameSymbol slug={gid.game?.slug} className="h-3.5 w-3.5" />
                      <span className="truncate">{gid.game?.name ?? 'Title'}</span>
                      {gid.region && (
                        <span className="text-xs font-normal text-[#A1A1AA]">
                          ({gid.region})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#C4B5FD] tabular-nums truncate">
                      {gid.in_game_name} • ID: {gid.in_game_id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteGameId(gid.id)}
                  aria-label={`Remove ${gid.game?.name ?? 'game'} ID`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#FCA5A5] hover:bg-[#EF4444]/15"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {games.length > 0 && (
          <form
            onSubmit={handleSaveGameId}
            className="grid grid-cols-1 gap-4 rounded-xl border border-white/[0.06] bg-[#14141B] p-4 sm:grid-cols-2 lg:grid-cols-4 items-end"
          >
            <GameOptionPicker
              label="Game Title"
              games={games}
              value={selectedGameId}
              onChange={setSelectedGameId}
              valueMode="id"
              requiredMark
            />

            <Input
              label="In-Game Name"
              required
              value={inGameName}
              onChange={(e) => setInGameName(e.target.value)}
              placeholder="Vortex#NA1"
            />

            <Input
              label="In-Game UID / Tag"
              required
              value={inGameId}
              onChange={(e) => setInGameId(e.target.value)}
              placeholder="5129384710"
            />

            <div className="flex gap-2 items-end">
              <Input
                label="Region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="APAC / NA"
                wrapperClassName="flex-1"
              />
              <Button type="submit" variant="primary" loading={savingGameId}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Link
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
