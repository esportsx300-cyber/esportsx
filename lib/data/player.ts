import 'server-only';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PUBLIC_PROFILE_COLUMNS, getLeaderboard } from '@/lib/data/public';
import type {
  Game,
  Match,
  Notification,
  PlayerGameId,
  Team,
  TeamInvitation,
  TeamMember,
  TournamentRegistration,
} from '@/types/database';

export interface PlayerTeamEntry {
  membership: TeamMember;
  team: Team;
  roster: TeamMember[];
}

export async function getPlayerDashboardData(userId: string) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      registrations: [] as TournamentRegistration[],
      teams: [] as PlayerTeamEntry[],
      incomingInvites: [] as TeamInvitation[],
      outgoingInvites: [] as TeamInvitation[],
      notifications: [] as Notification[],
      unreadCount: 0,
      gameIds: [] as PlayerGameId[],
      matches: [] as Match[],
      stats: { points: 0, wins: 0, matchesPlayed: 0, rank: null as number | null },
    };
  }

  const [
    { data: registrations },
    { data: myMemberships },
    { data: incomingInvites },
    { data: notifications },
    { count: unreadCount },
    { data: gameIds },
    leaderboard,
  ] = await Promise.all([
    supabase
      .from('tournament_registrations')
      .select(
        '*, tournament:tournaments(*, game:games(*)), team:teams(id, name, slug, tag, logo_url)'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('team_members')
      .select('*, team:teams(*, primary_game:games(*))')
      .eq('user_id', userId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('team_invitations')
      .select(
        `*, team:teams(*, primary_game:games(*)), inviter:profiles!team_invitations_invited_by_fkey(${PUBLIC_PROFILE_COLUMNS})`
      )
      .eq('invited_user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false),
    supabase
      .from('player_game_ids')
      .select('*, game:games(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    getLeaderboard({ entity: 'player', window: 'overall', limit: 250 }),
  ]);

  const teamIds = ((myMemberships ?? []) as unknown as Array<{ team?: Team | null }>)
    .map((m) => m.team?.id)
    .filter((id): id is string => Boolean(id));

  let teams: PlayerTeamEntry[] = [];
  let outgoingInvites: TeamInvitation[] = [];
  let teamRegs: TournamentRegistration[] = [];

  if (teamIds.length > 0) {
    const [{ data: allMembers }, { data: outInv }, { data: tRegs }] =
      await Promise.all([
        supabase
          .from('team_members')
          .select(`*, profile:profiles!team_members_user_id_fkey(${PUBLIC_PROFILE_COLUMNS})`)
          .in('team_id', teamIds)
          .order('joined_at', { ascending: true }),
        supabase
          .from('team_invitations')
          .select(
            `*, team:teams(id, name, slug, tag), invited_user:profiles!team_invitations_invited_user_id_fkey(${PUBLIC_PROFILE_COLUMNS})`
          )
          .in('team_id', teamIds)
          .eq('status', 'pending')
          .order('created_at', { ascending: false }),
        supabase
          .from('tournament_registrations')
          .select(
            '*, tournament:tournaments(*, game:games(*)), team:teams(id, name, slug, tag, logo_url)'
          )
          .in('team_id', teamIds)
          .order('created_at', { ascending: false }),
      ]);

    const rosterByTeam = new Map<string, TeamMember[]>();
    for (const m of (allMembers ?? []) as unknown as TeamMember[]) {
      const list = rosterByTeam.get(m.team_id) ?? [];
      list.push(m);
      rosterByTeam.set(m.team_id, list);
    }

    teams = ((myMemberships ?? []) as unknown as Array<TeamMember & { team: Team | null }>)
      .filter((m): m is TeamMember & { team: Team } => Boolean(m.team))
      .map((m) => ({
        membership: m,
        team: m.team,
        roster: rosterByTeam.get(m.team.id) ?? [],
      }));

    outgoingInvites = (outInv ?? []) as unknown as TeamInvitation[];
    teamRegs = (tRegs ?? []) as unknown as TournamentRegistration[];
  }

  // Merge solo + team registrations without duplicates
  const mergedRegMap = new Map<string, TournamentRegistration>();
  for (const r of [
    ...((registrations ?? []) as unknown as TournamentRegistration[]),
    ...teamRegs,
  ]) {
    mergedRegMap.set(r.id, r);
  }
  const mergedRegs = Array.from(mergedRegMap.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Fetch matches involving any of the user's registration IDs
  const activeRegIds = mergedRegs
    .filter((r) => r.status === 'approved')
    .map((r) => r.id);

  let matches: Match[] = [];
  if (activeRegIds.length > 0) {
    const idCsv = activeRegIds.join(',');
    const { data: matchRows } = await supabase
      .from('matches')
      .select(
        '*, tournament:tournaments(id, title, slug, format), game:games(id, name, slug, short_code, cover_url)'
      )
      .or(`participant_a_reg_id.in.(${idCsv}),participant_b_reg_id.in.(${idCsv})`)
      .order('scheduled_at', { ascending: false })
      .limit(12);

    matches = (matchRows ?? []) as unknown as Match[];
  }

  const lbEntry = leaderboard.find((e) => e.entity_id === userId);

  return {
    registrations: mergedRegs,
    teams,
    incomingInvites: (incomingInvites ?? []) as unknown as TeamInvitation[],
    outgoingInvites,
    notifications: (notifications ?? []) as unknown as Notification[],
    unreadCount: unreadCount ?? 0,
    gameIds: (gameIds ?? []) as unknown as PlayerGameId[],
    matches,
    stats: {
      points: lbEntry?.points ?? 0,
      wins: lbEntry?.wins ?? 0,
      matchesPlayed: lbEntry?.matches_played ?? 0,
      rank: lbEntry?.rank ?? null,
    },
  };
}

export async function getAllActiveGamesForSelect(): Promise<Game[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('games')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  return (data ?? []) as Game[];
}
