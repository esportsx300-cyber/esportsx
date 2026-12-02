import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Award, Gamepad2, Lock, Shield, Trophy, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { getPublicProfileData } from '@/lib/data/public';
import { formatDate, getFallbackGameCover } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicProfileData(username);
  if (!data) return { title: 'Player Not Found' };
  const display = data.profile.gamer_tag || data.profile.username;
  return {
    title: `${display} (@${data.profile.username})`,
    description: data.profile.bio || `Competitive player profile for ${display} on E-SPORT X.`,
  };
}

async function PlayerProfileContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await getPublicProfileData(username);
  if (!data) notFound();

  const { profile, gameIds, teams, stats, registrations } = data;
  const showStats = profile.privacy_settings?.show_stats !== false;
  const showHistory = profile.privacy_settings?.show_history !== false;
  const displayName = profile.gamer_tag || profile.username;

  return (
    <div className="esx-container py-10 md:py-14 space-y-8">
      <Card padding="lg" className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-5">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#14141B] flex items-center justify-center">
            {profile.avatar_url ? (
              <SafeImage
                src={profile.avatar_url}
                fallbackSrc="/brand/esportx-mark.svg"
                alt={`${displayName} avatar`}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <span className="font-display text-2xl font-bold text-[#C4B5FD]">
                {displayName.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
                {displayName}
              </h1>
              <Badge variant="purple">@{profile.username}</Badge>
              {profile.role !== 'player' && (
                <Badge variant="blue">{profile.role}</Badge>
              )}
              {profile.account_status !== 'active' && (
                <Badge variant="danger">{profile.account_status}</Badge>
              )}
            </div>
            {profile.bio && (
              <p className="max-w-2xl text-sm leading-relaxed text-[#A1A1AA]">
                {profile.bio}
              </p>
            )}
            <p className="text-xs text-[#71717A] tabular-nums">
              Competitor since {formatDate(profile.created_at)}
            </p>
          </div>
        </div>

        {teams.length > 0 && (
          <div className="rounded-xl border border-white/[0.08] bg-[#14141B] p-4 min-w-[220px]">
            <p className="label-tracked text-[#A1A1AA]">Primary Team</p>
            <Link
              href={`/teams/${teams[0].slug}`}
              className="mt-1.5 inline-flex items-center gap-2 font-display text-base font-semibold text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              <Shield className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              <span>
                {teams[0].name} [{teams[0].tag}]
              </span>
            </Link>
          </div>
        )}
      </Card>

      {showStats ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Card padding="md">
            <p className="text-xs text-[#A1A1AA]">Global Rank</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
              {stats.rank ? `#${stats.rank}` : 'Unranked'}
            </p>
          </Card>
          <Card padding="md">
            <p className="text-xs text-[#A1A1AA]">Total Points</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#C4B5FD] tabular-nums">
              {stats.points.toLocaleString()}
            </p>
          </Card>
          <Card padding="md">
            <p className="text-xs text-[#A1A1AA]">Verified Wins</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#10B981] tabular-nums">
              {stats.wins}
            </p>
          </Card>
          <Card padding="md">
            <p className="text-xs text-[#A1A1AA]">Matches Played</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
              {stats.matchesPlayed}
            </p>
          </Card>
        </div>
      ) : (
        <Card className="flex items-center gap-3 text-sm text-[#A1A1AA]">
          <Lock className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
          <span>This player has restricted public competitive statistics visibility.</span>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />
            Verified Game IDs
          </h2>
          {gameIds.length === 0 ? (
            <p className="mt-4 text-sm text-[#A1A1AA]">
              No game IDs linked publicly yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {gameIds.map((gid) => (
                <li
                  key={gid.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#14141B] px-4 py-3 text-sm"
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
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                        <GameSymbol slug={gid.game?.slug} className="h-3.5 w-3.5" />
                        <span>{gid.game?.name ?? 'Game'}</span>
                      </span>
                      {gid.region && (
                        <span className="ml-2 text-xs text-[#A1A1AA]">({gid.region})</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <p className="font-medium text-[#C4B5FD]">{gid.in_game_name}</p>
                    <p className="text-xs text-[#A1A1AA]">ID: {gid.in_game_id}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
            Teams & Favorite Titles
          </h2>
          {teams.length > 0 && (
            <div className="mt-4 space-y-2">
              {teams.map((t) => (
                <Link
                  key={t.id}
                  href={`/teams/${t.slug}`}
                  className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#14141B] px-4 py-3 text-sm hover:border-[#7C3AED]/45"
                >
                  <span className="font-semibold text-[#F8FAFC]">
                    {t.name} [{t.tag}]
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                    {t.primary_game && (
                      <GameSymbol slug={t.primary_game.slug} className="h-3.5 w-3.5" />
                    )}
                    <span>{t.primary_game?.name ?? 'Multi-Title'}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}

          {profile.favorite_games?.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.favorite_games.map((g) => (
                <Badge key={g} variant="default">
                  {g}
                </Badge>
              ))}
            </div>
          ) : (
            teams.length === 0 && (
              <p className="mt-4 text-sm text-[#A1A1AA]">
                No team memberships or favorite titles listed yet.
              </p>
            )
          )}
        </Card>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
          <Award className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
          Tournament History
        </h2>
        {!showHistory ? (
          <Card className="flex items-center gap-3 text-sm text-[#A1A1AA]">
            <Lock className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
            <span>This player has hidden their public tournament participation history.</span>
          </Card>
        ) : registrations.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
            title="No completed tournament entries yet"
            description="Approved tournament participation will appear here once this player enters competitive events."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {registrations.map((reg) =>
              reg.tournament ? (
                <Card key={reg.id} interactive>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="purple">
                      {reg.tournament.game?.short_code ?? 'ESX'}
                    </Badge>
                    <span className="text-xs text-[#A1A1AA] tabular-nums">
                      {formatDate(reg.tournament.starts_at)}
                    </span>
                  </div>
                  <Link
                    href={`/tournaments/${reg.tournament.slug}`}
                    className="mt-2.5 block font-display text-base font-semibold text-[#F8FAFC] hover:text-[#C4B5FD]"
                  >
                    {reg.tournament.title}
                  </Link>
                </Card>
              ) : null
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PlayerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PlayerProfileContent params={params} />
    </Suspense>
  );
}
