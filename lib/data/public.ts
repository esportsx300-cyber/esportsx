import 'server-only';
import { connection } from 'next/server';
import { createPublicSupabaseClient, createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type {
  Game,
  LeaderboardEntry,
  Match,
  MatchParticipantSummary,
  MatchStatus,
  NewsCategory,
  NewsPost,
  PlayerGameId,
  PublicProfile,
  Team,
  TeamMember,
  Tournament,
  TournamentFormat,
  TournamentRegistration,
  TournamentStanding,
  TournamentStatus,
  UserRole,
} from '@/types/database';

export const PUBLIC_PROFILE_COLUMNS =
  'id, username, full_name, gamer_tag, avatar_url, bio, favorite_games, role, account_status, privacy_settings, created_at, updated_at';

export interface SessionSummary {
  userId: string;
  username: string;
  gamerTag: string | null;
  avatarUrl: string | null;
  role: UserRole;
  unreadNotifications: number;
}

export async function getSessionSummary(): Promise<SessionSummary | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) return null;

    const [{ data: profile }, { count }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, username, gamer_tag, avatar_url, role, account_status')
        .eq('id', user.id)
        .maybeSingle(),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false),
    ]);

    if (!profile) return null;
    return {
      userId: profile.id,
      username: profile.username,
      gamerTag: profile.gamer_tag,
      avatarUrl: profile.avatar_url,
      role: profile.role as UserRole,
      unreadNotifications: count ?? 0,
    };
  } catch {
    return null;
  }
}

export async function getActiveGames(): Promise<Game[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error || !data) return [];
  return data as Game[];
}

export async function getGameBySlug(slug: string): Promise<Game | null> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data) return null;
  return data as Game;
}

export async function getFeaturedTournaments(limit = 6): Promise<Tournament[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('tournaments')
    .select('*, game:games(*)')
    .neq('status', 'draft')
    .neq('status', 'archived')
    .order('is_featured', { ascending: false })
    .order('starts_at', { ascending: true })
    .limit(limit);

  if (error || !data) return [];
  const tournaments = data as Tournament[];
  return attachFilledCounts(tournaments);
}

export interface TournamentFilterParams {
  status?: string;
  q?: string;
  game?: string;
  format?: string;
  regStatus?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrize?: string;
  page?: number;
  pageSize?: number;
}

export async function getTournamentsList(
  filters: TournamentFilterParams
): Promise<{ items: Tournament[]; total: number }> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { items: [], total: 0 };

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(24, Math.max(6, filters.pageSize ?? 9));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('tournaments')
    .select('*, game:games!inner(*)', { count: 'exact' })
    .neq('status', 'draft')
    .neq('status', 'archived');

  if (filters.status && filters.status !== 'all') {
    if (filters.status === 'upcoming') {
      query = query.in('status', ['published', 'closed']);
    } else if (
      (['live', 'completed', 'cancelled', 'published', 'closed'] as TournamentStatus[]).includes(
        filters.status as TournamentStatus
      )
    ) {
      query = query.eq('status', filters.status);
    }
  }

  if (filters.q?.trim()) {
    query = query.ilike('title', `%${filters.q.trim()}%`);
  }

  if (filters.game && filters.game !== 'all') {
    query = query.eq('game.slug', filters.game);
  }

  if (
    filters.format &&
    filters.format !== 'all' &&
    (['single_elimination', 'double_elimination', 'round_robin', 'swiss', 'points'] as TournamentFormat[]).includes(
      filters.format as TournamentFormat
    )
  ) {
    query = query.eq('format', filters.format);
  }

  const nowIso = new Date().toISOString();
  if (filters.regStatus === 'open') {
    query = query.eq('status', 'published').gte('registration_deadline', nowIso);
  } else if (filters.regStatus === 'closed') {
    query = query.or(`status.eq.closed,registration_deadline.lt.${nowIso}`);
  }

  if (filters.dateFrom) {
    const parsedFrom = new Date(filters.dateFrom);
    if (!Number.isNaN(parsedFrom.getTime())) {
      query = query.gte('starts_at', parsedFrom.toISOString());
    }
  }
  if (filters.dateTo) {
    const rawTo = filters.dateTo.trim();
    const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(rawTo)
      ? `${rawTo}T23:59:59.999Z`
      : rawTo;
    const parsedTo = new Date(isoCandidate);
    if (!Number.isNaN(parsedTo.getTime())) {
      query = query.lte('starts_at', parsedTo.toISOString());
    }
  }

  const hasClientFilter =
    filters.regStatus === 'full' ||
    filters.regStatus === 'open' ||
    Boolean(filters.minPrize && filters.minPrize !== 'all');

  if (!hasClientFilter) {
    const { data, count, error } = await query
      .order('is_featured', { ascending: false })
      .order('starts_at', { ascending: true })
      .range(from, to);

    if (error || !data) return { items: [], total: 0 };
    const items = await attachFilledCounts(data as Tournament[]);
    return { items, total: count ?? items.length };
  }

  const { data, error } = await query
    .order('is_featured', { ascending: false })
    .order('starts_at', { ascending: true })
    .limit(200);

  if (error || !data) return { items: [], total: 0 };

  let items = await attachFilledCounts(data as Tournament[]);

  if (filters.regStatus === 'full') {
    items = items.filter((t) => (t.filled_slots ?? 0) >= t.max_slots);
  } else if (filters.regStatus === 'open') {
    items = items.filter((t) => (t.filled_slots ?? 0) < t.max_slots);
  }

  if (filters.minPrize && filters.minPrize !== 'all') {
    const threshold = Number(filters.minPrize);
    if (!Number.isNaN(threshold) && threshold > 0) {
      items = items.filter((t) => {
        const numeric = Number(t.prize_pool.replace(/[^0-9.]/g, ''));
        return !Number.isNaN(numeric) && numeric >= threshold;
      });
    }
  }

  return {
    items: items.slice(from, to + 1),
    total: items.length,
  };
}

async function attachFilledCounts(tournaments: Tournament[]): Promise<Tournament[]> {
  if (tournaments.length === 0) return [];
  const supabase = createPublicSupabaseClient();
  if (!supabase) return tournaments;

  const ids = tournaments.map((t) => t.id);
  const { data } = await supabase
    .from('tournament_registrations')
    .select('tournament_id, status')
    .in('tournament_id', ids)
    .in('status', ['submitted', 'pending', 'approved']);

  const countMap = new Map<string, number>();
  for (const row of data ?? []) {
    const tid = row.tournament_id as string;
    countMap.set(tid, (countMap.get(tid) ?? 0) + 1);
  }

  return tournaments.map((t) => ({
    ...t,
    filled_slots: countMap.get(t.id) ?? 0,
  }));
}

export async function getTournamentBySlug(slug: string): Promise<Tournament | null> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('tournaments')
    .select('*, game:games(*)')
    .eq('slug', slug)
    .neq('status', 'draft')
    .maybeSingle();

  if (error || !data) return null;
  const [enriched] = await attachFilledCounts([data as Tournament]);
  return enriched ?? null;
}

export async function getApprovedParticipants(
  tournamentId: string
): Promise<TournamentRegistration[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('tournament_registrations')
    .select(
      `id, tournament_id, user_id, team_id, roster_snapshot, status, created_at, updated_at,
       profile:profiles!tournament_registrations_user_id_fkey(${PUBLIC_PROFILE_COLUMNS}),
       team:teams(id, name, slug, tag, logo_url)`
    )
    .eq('tournament_id', tournamentId)
    .eq('status', 'approved')
    .order('created_at', { ascending: true });

  if (error || !data) return [];
  return data as unknown as TournamentRegistration[];
}

export async function getTournamentMatches(tournamentId: string): Promise<Match[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('matches')
    .select('*, game:games(id, name, slug, short_code, cover_url)')
    .eq('tournament_id', tournamentId)
    .order('round_number', { ascending: true })
    .order('match_number', { ascending: true });

  if (error || !data) return [];
  return hydrateMatchParticipants(data as Match[]);
}

async function hydrateMatchParticipants(matches: Match[]): Promise<Match[]> {
  if (matches.length === 0) return [];
  const supabase = createPublicSupabaseClient();
  if (!supabase) return matches;

  const regIds = new Set<string>();
  for (const m of matches) {
    if (m.participant_a_reg_id) regIds.add(m.participant_a_reg_id);
    if (m.participant_b_reg_id) regIds.add(m.participant_b_reg_id);
  }
  if (regIds.size === 0) return matches;

  const { data: regs } = await supabase
    .from('tournament_registrations')
    .select(
      `id,
       profile:profiles!tournament_registrations_user_id_fkey(username, gamer_tag),
       team:teams(name, slug, tag)`
    )
    .in('id', Array.from(regIds));

  const regMap = new Map<string, MatchParticipantSummary>();
  for (const row of (regs ?? []) as unknown as Array<{
    id: string;
    profile?: { username: string; gamer_tag: string | null } | null;
    team?: { name: string; slug: string; tag: string } | null;
  }>) {
    regMap.set(row.id, {
      registration_id: row.id,
      display_name: row.team?.name ?? row.profile?.gamer_tag ?? row.profile?.username ?? 'Participant',
      tag: row.team?.tag ?? null,
      team_slug: row.team?.slug ?? null,
      username: row.profile?.username ?? null,
    });
  }

  return matches.map((m) => ({
    ...m,
    participant_a: m.participant_a_reg_id ? regMap.get(m.participant_a_reg_id) ?? null : null,
    participant_b: m.participant_b_reg_id ? regMap.get(m.participant_b_reg_id) ?? null : null,
  }));
}

export async function getTournamentStandings(
  tournamentId: string
): Promise<TournamentStanding[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('tournament_standings')
    .select('*')
    .eq('tournament_id', tournamentId)
    .order('placement', { ascending: true, nullsFirst: false })
    .order('points', { ascending: false })
    .order('wins', { ascending: false });

  if (error || !data) return [];

  const rows = data as TournamentStanding[];
  const regIds = rows.map((r) => r.registration_id);
  if (regIds.length === 0) return rows;

  const { data: regs } = await supabase
    .from('tournament_registrations')
    .select(
      `id,
       profile:profiles!tournament_registrations_user_id_fkey(username, gamer_tag),
       team:teams(name, slug, tag)`
    )
    .in('id', regIds);

  const regMap = new Map<string, MatchParticipantSummary>();
  for (const row of (regs ?? []) as unknown as Array<{
    id: string;
    profile?: { username: string; gamer_tag: string | null } | null;
    team?: { name: string; slug: string; tag: string } | null;
  }>) {
    regMap.set(row.id, {
      registration_id: row.id,
      display_name: row.team?.name ?? row.profile?.gamer_tag ?? row.profile?.username ?? 'Participant',
      tag: row.team?.tag ?? null,
      team_slug: row.team?.slug ?? null,
      username: row.profile?.username ?? null,
    });
  }

  return rows.map((row) => ({
    ...row,
    participant: regMap.get(row.registration_id) ?? null,
  }));
}

export async function getMatchesList(options?: {
  status?: string;
  gameSlug?: string;
  limit?: number;
}): Promise<Match[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('matches')
    .select(
      '*, tournament:tournaments(id, title, slug, format), game:games!inner(id, name, slug, short_code, cover_url)'
    );

  if (
    options?.status &&
    options.status !== 'all' &&
    (['scheduled', 'live', 'completed', 'cancelled'] as MatchStatus[]).includes(
      options.status as MatchStatus
    )
  ) {
    query = query.eq('status', options.status);
  } else {
    query = query.neq('status', 'cancelled');
  }

  if (options?.gameSlug && options.gameSlug !== 'all') {
    query = query.eq('game.slug', options.gameSlug);
  }

  const { data, error } = await query
    .order('status', { ascending: true })
    .order('scheduled_at', { ascending: true })
    .limit(options?.limit ?? 30);

  if (error || !data) return [];
  return hydrateMatchParticipants(data as Match[]);
}

export async function getMatchById(id: string): Promise<Match | null> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('matches')
    .select(
      '*, tournament:tournaments(id, title, slug, format), game:games(id, name, slug, short_code, cover_url)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return null;
  const [hydrated] = await hydrateMatchParticipants([data as Match]);
  return hydrated ?? null;
}

export async function getLeaderboard(options?: {
  entity?: 'player' | 'team';
  window?: 'overall' | 'weekly' | 'monthly';
  gameSlug?: string;
  search?: string;
  limit?: number;
}): Promise<LeaderboardEntry[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const entity = options?.entity ?? 'player';
  const windowType = options?.window ?? 'overall';
  const limit = options?.limit ?? 50;

  let gameId: string | null = null;
  if (options?.gameSlug && options.gameSlug !== 'all') {
    const { data: game } = await supabase
      .from('games')
      .select('id')
      .eq('slug', options.gameSlug)
      .maybeSingle();
    if (!game) return [];
    gameId = game.id as string;
  }

  let query = supabase.from('leaderboard_points').select('*');

  if (gameId) {
    query = query.eq('game_id', gameId);
  }

  if (windowType === 'weekly') {
    const weekAgo = new Date(Date.now() - 7 * 86400 * 1000).toISOString();
    query = query.gte('recorded_at', weekAgo);
  } else if (windowType === 'monthly') {
    const monthAgo = new Date(Date.now() - 30 * 86400 * 1000).toISOString();
    query = query.gte('recorded_at', monthAgo);
  }

  if (entity === 'player') {
    query = query.not('user_id', 'is', null);
  } else {
    query = query.not('team_id', 'is', null);
  }

  const { data: rows, error } = await query;
  if (error || !rows || rows.length === 0) return [];

  const aggMap = new Map<
    string,
    { points: number; wins: number; matches: number }
  >();

  for (const row of rows as Array<{
    user_id: string | null;
    team_id: string | null;
    points_awarded: number;
    is_win: boolean;
  }>) {
    const key = entity === 'player' ? row.user_id : row.team_id;
    if (!key) continue;
    const prev = aggMap.get(key) ?? { points: 0, wins: 0, matches: 0 };
    aggMap.set(key, {
      points: prev.points + (row.points_awarded ?? 0),
      wins: prev.wins + (row.is_win ? 1 : 0),
      matches: prev.matches + 1,
    });
  }

  const entityIds = Array.from(aggMap.keys());
  if (entityIds.length === 0) return [];

  const entries: LeaderboardEntry[] = [];

  if (entity === 'player') {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, gamer_tag, avatar_url, privacy_settings, account_status')
      .in('id', entityIds)
      .eq('account_status', 'active');

    for (const p of (profiles ?? []) as Array<{
      id: string;
      username: string;
      gamer_tag: string | null;
      avatar_url: string | null;
      privacy_settings: { show_stats?: boolean } | null;
    }>) {
      if (p.privacy_settings?.show_stats === false) continue;
      const stats = aggMap.get(p.id);
      if (!stats) continue;
      entries.push({
        rank: 0,
        entity_id: p.id,
        entity_type: 'player',
        name: p.gamer_tag || p.username,
        slug_or_username: p.username,
        subtitle: `@${p.username}`,
        avatar_or_logo: p.avatar_url,
        points: stats.points,
        wins: stats.wins,
        matches_played: stats.matches,
        win_rate: stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 100) : 0,
      });
    }
  } else {
    const { data: teams } = await supabase
      .from('teams')
      .select('id, name, slug, tag, logo_url')
      .in('id', entityIds);

    for (const t of (teams ?? []) as Array<{
      id: string;
      name: string;
      slug: string;
      tag: string;
      logo_url: string | null;
    }>) {
      const stats = aggMap.get(t.id);
      if (!stats) continue;
      entries.push({
        rank: 0,
        entity_id: t.id,
        entity_type: 'team',
        name: t.name,
        slug_or_username: t.slug,
        subtitle: `[${t.tag}]`,
        avatar_or_logo: t.logo_url,
        points: stats.points,
        wins: stats.wins,
        matches_played: stats.matches,
        win_rate: stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 100) : 0,
      });
    }
  }

  entries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.win_rate - a.win_rate;
  });

  const ranked = entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  const searchQ = options?.search?.trim().toLowerCase();
  const filtered = searchQ
    ? ranked.filter(
        (e) =>
          e.name.toLowerCase().includes(searchQ) ||
          e.slug_or_username.toLowerCase().includes(searchQ) ||
          (e.subtitle && e.subtitle.toLowerCase().includes(searchQ))
      )
    : ranked;

  return filtered.slice(0, limit);
}

export async function getPublishedNews(options?: {
  category?: string;
  q?: string;
  limit?: number;
}): Promise<NewsPost[]> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('news_posts')
    .select(
      '*, author:profiles!news_posts_author_id_fkey(id, username, gamer_tag, avatar_url)'
    )
    .eq('status', 'published');

  if (
    options?.category &&
    options.category !== 'all' &&
    (['announcement', 'tournament_update', 'platform_news', 'rules_advisory'] as NewsCategory[]).includes(
      options.category as NewsCategory
    )
  ) {
    query = query.eq('category', options.category);
  }

  if (options?.q?.trim()) {
    const q = options.q.trim().replace(/[,()]/g, ' ');
    query = query.or(`title.ilike.%${q}%,summary.ilike.%${q}%`);
  }

  const { data, error } = await query
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(options?.limit ?? 20);

  if (error || !data) return [];
  return data as unknown as NewsPost[];
}

export async function getNewsBySlug(slug: string): Promise<NewsPost | null> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('news_posts')
    .select(
      '*, author:profiles!news_posts_author_id_fkey(id, username, gamer_tag, avatar_url)'
    )
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as NewsPost;
}

export async function getPublicProfileData(username: string): Promise<{
  profile: PublicProfile;
  gameIds: PlayerGameId[];
  teams: Team[];
  stats: { points: number; wins: number; matchesPlayed: number; rank: number | null };
  registrations: TournamentRegistration[];
} | null> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq('username', username)
    .maybeSingle();

  if (error || !profile) return null;

  const pubProfile = profile as PublicProfile;
  const showStats = pubProfile.privacy_settings?.show_stats !== false;
  const showHistory = pubProfile.privacy_settings?.show_history !== false;

  const [{ data: gameIds }, { data: memberships }, allLeaderboard, { data: regs }] =
    await Promise.all([
      supabase
        .from('player_game_ids')
        .select('*, game:games(*)')
        .eq('user_id', pubProfile.id),
      supabase
        .from('team_members')
        .select('team:teams(*, primary_game:games(*))')
        .eq('user_id', pubProfile.id),
      showStats ? getLeaderboard({ entity: 'player', window: 'overall', limit: 250 }) : Promise.resolve([]),
      showHistory
        ? supabase
            .from('tournament_registrations')
            .select('*, tournament:tournaments(*, game:games(*))')
            .eq('user_id', pubProfile.id)
            .eq('status', 'approved')
            .order('created_at', { ascending: false })
            .limit(12)
        : Promise.resolve({ data: [] }),
    ]);

  const lbEntry = allLeaderboard.find((entry) => entry.entity_id === pubProfile.id);

  const teams = ((memberships ?? []) as unknown as Array<{ team: Team | null }>)
    .map((m) => m.team)
    .filter((t): t is Team => Boolean(t));

  return {
    profile: pubProfile,
    gameIds: (gameIds ?? []) as PlayerGameId[],
    teams,
    stats: {
      points: lbEntry?.points ?? 0,
      wins: lbEntry?.wins ?? 0,
      matchesPlayed: lbEntry?.matches_played ?? 0,
      rank: lbEntry?.rank ?? null,
    },
    registrations: ((regs ?? []) as unknown as TournamentRegistration[]) ?? [],
  };
}

export async function getPublicTeamData(slug: string): Promise<{
  team: Team;
  roster: TeamMember[];
  stats: { points: number; wins: number; matchesPlayed: number; rank: number | null };
  registrations: TournamentRegistration[];
} | null> {
  await connection();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data: team, error } = await supabase
    .from('teams')
    .select(
      `*, primary_game:games(*), captain:profiles!teams_captain_id_fkey(${PUBLIC_PROFILE_COLUMNS})`
    )
    .eq('slug', slug)
    .maybeSingle();

  if (error || !team) return null;

  const [{ data: members }, leaderboard, { data: regs }] = await Promise.all([
    supabase
      .from('team_members')
      .select(`*, profile:profiles!team_members_user_id_fkey(${PUBLIC_PROFILE_COLUMNS})`)
      .eq('team_id', team.id)
      .order('joined_at', { ascending: true }),
    getLeaderboard({ entity: 'team', window: 'overall', limit: 250 }),
    supabase
      .from('tournament_registrations')
      .select('*, tournament:tournaments(*, game:games(*))')
      .eq('team_id', team.id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(12),
  ]);

  const lbEntry = leaderboard.find((e) => e.entity_id === team.id);

  return {
    team: team as unknown as Team,
    roster: (members ?? []) as unknown as TeamMember[],
    stats: {
      points: lbEntry?.points ?? 0,
      wins: lbEntry?.wins ?? 0,
      matchesPlayed: lbEntry?.matches_played ?? 0,
      rank: lbEntry?.rank ?? null,
    },
    registrations: ((regs ?? []) as unknown as TournamentRegistration[]) ?? [],
  };
}
