import 'server-only';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PUBLIC_PROFILE_COLUMNS } from '@/lib/data/public';
import type {
  AdminAuditLog,
  ContactMessage,
  Game,
  Match,
  MatchParticipantSummary,
  NewsPost,
  Profile,
  Tournament,
  TournamentRegistration,
  UserRole,
} from '@/types/database';

export async function getAdminReader() {
  const admin = createAdminSupabaseClient();
  if (admin) return admin;
  return await createServerSupabaseClient();
}

export async function writeAuditLog(params: {
  actorId: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  const writer = await getAdminReader();
  if (!writer) return;

  await writer.from('admin_audit_logs').insert({
    actor_id: params.actorId,
    actor_role: params.actorRole,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    details: params.details ?? {},
  });
}

export async function getAdminOverviewStats() {
  const db = await getAdminReader();
  if (!db) {
    return {
      usersCount: 0,
      teamsCount: 0,
      tournamentsCount: 0,
      liveTournaments: 0,
      upcomingTournaments: 0,
      matchesCount: 0,
      pendingRegistrations: 0,
      openTickets: 0,
      recentAudit: [] as AdminAuditLog[],
      pendingRegRows: [] as TournamentRegistration[],
      openTicketRows: [] as ContactMessage[],
    };
  }

  const [
    usersRes,
    teamsRes,
    tournamentsRes,
    liveRes,
    upcomingRes,
    matchesRes,
    pendingRegCountRes,
    openTicketsCountRes,
    recentAuditRes,
    pendingRegRowsRes,
    openTicketRowsRes,
  ] = await Promise.all([
    db.from('profiles').select('id', { count: 'exact', head: true }),
    db.from('teams').select('id', { count: 'exact', head: true }),
    db.from('tournaments').select('id', { count: 'exact', head: true }),
    db
      .from('tournaments')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'live'),
    db
      .from('tournaments')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published'),
    db.from('matches').select('id', { count: 'exact', head: true }),
    db
      .from('tournament_registrations')
      .select('id', { count: 'exact', head: true })
      .in('status', ['submitted', 'pending']),
    db
      .from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open'),
    db
      .from('admin_audit_logs')
      .select('*, actor:profiles!admin_audit_logs_actor_id_fkey(id, username, gamer_tag)')
      .order('created_at', { ascending: false })
      .limit(10),
    db
      .from('tournament_registrations')
      .select(
        `*, tournament:tournaments(id, title, slug), profile:profiles!tournament_registrations_user_id_fkey(${PUBLIC_PROFILE_COLUMNS}), team:teams(id, name, slug, tag)`
      )
      .in('status', ['submitted', 'pending'])
      .order('created_at', { ascending: true })
      .limit(8),
    db
      .from('contact_messages')
      .select('*')
      .eq('status', 'open')
      .order('created_at', { ascending: true })
      .limit(6),
  ]);

  return {
    usersCount: usersRes.count ?? 0,
    teamsCount: teamsRes.count ?? 0,
    tournamentsCount: tournamentsRes.count ?? 0,
    liveTournaments: liveRes.count ?? 0,
    upcomingTournaments: upcomingRes.count ?? 0,
    matchesCount: matchesRes.count ?? 0,
    pendingRegistrations: pendingRegCountRes.count ?? 0,
    openTickets: openTicketsCountRes.count ?? 0,
    recentAudit: (recentAuditRes.data ?? []) as unknown as AdminAuditLog[],
    pendingRegRows: (pendingRegRowsRes.data ?? []) as unknown as TournamentRegistration[],
    openTicketRows: (openTicketRowsRes.data ?? []) as unknown as ContactMessage[],
  };
}

export async function getAdminUsers(): Promise<
  Array<Profile & { team_count?: number }>
> {
  const db = await getAdminReader();
  if (!db) return [];
  const admin = createAdminSupabaseClient();

  const { data } = await db
    .from('profiles')
    .select(admin ? '*' : PUBLIC_PROFILE_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(500);

  if (!data) return [];

  const { data: memberships } = await db
    .from('team_members')
    .select('user_id');

  const countMap = new Map<string, number>();
  for (const m of memberships ?? []) {
    const uid = m.user_id as string;
    countMap.set(uid, (countMap.get(uid) ?? 0) + 1);
  }

  return (data as unknown as Profile[]).map((p) => ({
    ...p,
    email: p.email ?? 'hidden-without-service-role',
    team_count: countMap.get(p.id) ?? 0,
  }));
}

export async function getAdminGames(): Promise<Game[]> {
  const db = await getAdminReader();
  if (!db) return [];
  const { data } = await db
    .from('games')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  return (data ?? []) as Game[];
}

export async function getAdminTournaments(): Promise<Tournament[]> {
  const db = await getAdminReader();
  if (!db) return [];
  const { data } = await db
    .from('tournaments')
    .select('*, game:games(*)')
    .order('created_at', { ascending: false })
    .limit(300);

  if (!data) return [];

  const ids = data.map((t) => t.id as string);
  const countMap = new Map<string, number>();
  if (ids.length > 0) {
    const { data: regs } = await db
      .from('tournament_registrations')
      .select('tournament_id')
      .in('tournament_id', ids)
      .in('status', ['submitted', 'pending', 'approved']);
    for (const r of regs ?? []) {
      const tid = r.tournament_id as string;
      countMap.set(tid, (countMap.get(tid) ?? 0) + 1);
    }
  }

  return (data as unknown as Tournament[]).map((t) => ({
    ...t,
    filled_slots: countMap.get(t.id) ?? 0,
  }));
}

export async function getAdminTournamentDetail(id: string) {
  const db = await getAdminReader();
  if (!db) return null;

  const { data: tournament } = await db
    .from('tournaments')
    .select('*, game:games(*)')
    .eq('id', id)
    .maybeSingle();

  if (!tournament) return null;

  const [{ data: registrations }, { data: matches }, { data: standings }] =
    await Promise.all([
      db
        .from('tournament_registrations')
        .select(
          `*, profile:profiles!tournament_registrations_user_id_fkey(${PUBLIC_PROFILE_COLUMNS}), team:teams(id, name, slug, tag, logo_url)`
        )
        .eq('tournament_id', id)
        .order('created_at', { ascending: true }),
      db
        .from('matches')
        .select('*')
        .eq('tournament_id', id)
        .order('round_number', { ascending: true })
        .order('match_number', { ascending: true }),
      db
        .from('tournament_standings')
        .select('*')
        .eq('tournament_id', id)
        .order('points', { ascending: false }),
    ]);

  const regList = (registrations ?? []) as unknown as TournamentRegistration[];
  const participantMap = new Map<string, MatchParticipantSummary>();
  for (const r of regList) {
    participantMap.set(r.id, {
      registration_id: r.id,
      display_name:
        r.team?.name ?? r.profile?.gamer_tag ?? r.profile?.username ?? 'Participant',
      tag: r.team?.tag ?? null,
      team_slug: r.team?.slug ?? null,
      username: r.profile?.username ?? null,
    });
  }

  const hydratedMatches = ((matches ?? []) as Match[]).map((m) => ({
    ...m,
    participant_a: m.participant_a_reg_id
      ? participantMap.get(m.participant_a_reg_id) ?? null
      : null,
    participant_b: m.participant_b_reg_id
      ? participantMap.get(m.participant_b_reg_id) ?? null
      : null,
  }));

  return {
    tournament: tournament as unknown as Tournament,
    registrations: regList,
    matches: hydratedMatches,
    standings: standings ?? [],
  };
}

export async function getAdminMatches(): Promise<{
  matches: Match[];
  tournaments: Array<{ id: string; title: string; game_id: string }>;
  registrationsByTournament: Record<string, MatchParticipantSummary[]>;
}> {
  const db = await getAdminReader();
  if (!db) {
    return { matches: [], tournaments: [], registrationsByTournament: {} };
  }

  const [{ data: matches }, { data: tournaments }, { data: regs }] =
    await Promise.all([
      db
        .from('matches')
        .select(
          '*, tournament:tournaments(id, title, slug, format), game:games(id, name, slug, short_code, cover_url)'
        )
        .order('scheduled_at', { ascending: false })
        .limit(300),
      db
        .from('tournaments')
        .select('id, title, game_id')
        .neq('status', 'archived')
        .order('starts_at', { ascending: false }),
      db
        .from('tournament_registrations')
        .select(
          `id, tournament_id, status, profile:profiles!tournament_registrations_user_id_fkey(username, gamer_tag), team:teams(name, slug, tag)`
        )
        .eq('status', 'approved'),
    ]);

  const regLookup = new Map<string, MatchParticipantSummary>();
  const registrationsByTournament: Record<string, MatchParticipantSummary[]> = {};

  for (const row of (regs ?? []) as unknown as Array<{
    id: string;
    tournament_id: string;
    profile?: { username: string; gamer_tag: string | null } | null;
    team?: { name: string; slug: string; tag: string } | null;
  }>) {
    const summary: MatchParticipantSummary = {
      registration_id: row.id,
      display_name:
        row.team?.name ??
        row.profile?.gamer_tag ??
        row.profile?.username ??
        'Participant',
      tag: row.team?.tag ?? null,
      team_slug: row.team?.slug ?? null,
      username: row.profile?.username ?? null,
    };
    regLookup.set(row.id, summary);
    const list = registrationsByTournament[row.tournament_id] ?? [];
    list.push(summary);
    registrationsByTournament[row.tournament_id] = list;
  }

  const hydrated = ((matches ?? []) as unknown as Match[]).map((m) => ({
    ...m,
    participant_a: m.participant_a_reg_id
      ? regLookup.get(m.participant_a_reg_id) ?? null
      : null,
    participant_b: m.participant_b_reg_id
      ? regLookup.get(m.participant_b_reg_id) ?? null
      : null,
  }));

  return {
    matches: hydrated,
    tournaments: (tournaments ?? []) as Array<{
      id: string;
      title: string;
      game_id: string;
    }>,
    registrationsByTournament,
  };
}

export async function getAdminNews(): Promise<NewsPost[]> {
  const db = await getAdminReader();
  if (!db) return [];
  const { data } = await db
    .from('news_posts')
    .select(
      '*, author:profiles!news_posts_author_id_fkey(id, username, gamer_tag, avatar_url)'
    )
    .order('created_at', { ascending: false })
    .limit(200);
  return (data ?? []) as unknown as NewsPost[];
}

export async function getAdminAuditLogs(): Promise<AdminAuditLog[]> {
  const db = await getAdminReader();
  if (!db) return [];
  const { data } = await db
    .from('admin_audit_logs')
    .select('*, actor:profiles!admin_audit_logs_actor_id_fkey(id, username, gamer_tag)')
    .order('created_at', { ascending: false })
    .limit(400);
  return (data ?? []) as unknown as AdminAuditLog[];
}

export async function getAdminSupportTickets(): Promise<ContactMessage[]> {
  const db = await getAdminReader();
  if (!db) return [];
  const { data } = await db
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(400);
  return (data ?? []) as ContactMessage[];
}

export async function getAdminAnalyticsData() {
  const db = await getAdminReader();
  if (!db) {
    return {
      registrationsOverTime: [] as Array<{ date: string; count: number }>,
      popularGames: [] as Array<{ game: string; tournaments: number; registrations: number }>,
      tournamentParticipation: [] as Array<{ title: string; filled: number; capacity: number }>,
      statusBreakdown: [] as Array<{ status: string; count: number }>,
    };
  }

  const [{ data: regs }, { data: tournaments }, { data: games }] =
    await Promise.all([
      db
        .from('tournament_registrations')
        .select('id, tournament_id, status, created_at')
        .order('created_at', { ascending: true })
        .limit(1000),
      db
        .from('tournaments')
        .select('id, title, game_id, max_slots, status')
        .limit(500),
      db.from('games').select('id, name, short_code').eq('is_active', true),
    ]);

  const dayMap = new Map<string, number>();
  const regPerTournament = new Map<string, number>();
  const statusMap = new Map<string, number>();

  for (const r of regs ?? []) {
    const day = String(r.created_at).slice(0, 10);
    dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
    const st = String(r.status);
    statusMap.set(st, (statusMap.get(st) ?? 0) + 1);
    if (['submitted', 'pending', 'approved'].includes(st)) {
      const tid = String(r.tournament_id);
      regPerTournament.set(tid, (regPerTournament.get(tid) ?? 0) + 1);
    }
  }

  const registrationsOverTime = Array.from(dayMap.entries())
    .slice(-14)
    .map(([date, count]) => ({ date, count }));

  const statusBreakdown = Array.from(statusMap.entries()).map(([status, count]) => ({
    status,
    count,
  }));

  const tournamentParticipation = (tournaments ?? [])
    .slice(0, 8)
    .map((t) => ({
      title: String(t.title).slice(0, 22),
      filled: regPerTournament.get(String(t.id)) ?? 0,
      capacity: Number(t.max_slots ?? 0),
    }));

  const gameLookup = new Map<string, string>();
  for (const g of games ?? []) {
    gameLookup.set(String(g.id), String(g.short_code || g.name));
  }

  const gameAgg = new Map<string, { tournaments: number; registrations: number }>();
  for (const t of tournaments ?? []) {
    const label = gameLookup.get(String(t.game_id)) ?? 'Other';
    const prev = gameAgg.get(label) ?? { tournaments: 0, registrations: 0 };
    gameAgg.set(label, {
      tournaments: prev.tournaments + 1,
      registrations: prev.registrations + (regPerTournament.get(String(t.id)) ?? 0),
    });
  }

  const popularGames = Array.from(gameAgg.entries()).map(([game, stats]) => ({
    game,
    ...stats,
  }));

  return {
    registrationsOverTime,
    popularGames,
    tournamentParticipation,
    statusBreakdown,
  };
}
