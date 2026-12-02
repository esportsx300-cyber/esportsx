-- ============================================================================
-- E-SPORT X — Complete Supabase PostgreSQL Schema, RLS, Triggers, RPCs & Storage
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. CORE TABLES (15 TABLES)
-- ============================================================================

-- 1.1 profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  email text not null unique,
  full_name text,
  gamer_tag text,
  avatar_url text,
  bio text,
  favorite_games text[] not null default '{}',
  role text not null default 'player'
    check (role in ('player', 'organizer', 'moderator', 'admin')),
  account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'banned')),
  privacy_settings jsonb not null default '{"show_stats": true, "show_history": true, "allow_team_invites": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-zA-Z0-9_]{3,24}$')
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_status on public.profiles(account_status);

-- 1.2 games
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  short_code text not null,
  genre text not null,
  description text not null,
  game_info text,
  cover_url text,
  icon_url text,
  default_team_size int not null default 1 check (default_team_size >= 1),
  supported_formats text[] not null default '{"single_elimination"}',
  is_active boolean not null default true,
  sort_order int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_games_active_sort on public.games(is_active, sort_order);

-- 1.3 player_game_ids
create table if not exists public.player_game_ids (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  in_game_name text not null,
  in_game_id text not null,
  region text,
  created_at timestamptz not null default now(),
  unique (user_id, game_id)
);

create index if not exists idx_player_game_ids_user on public.player_game_ids(user_id);

-- 1.4 teams
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  tag text not null check (char_length(tag) between 2 and 8),
  logo_url text,
  description text,
  primary_game_id uuid references public.games(id) on delete set null,
  captain_id uuid not null references public.profiles(id) on delete restrict,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_teams_captain on public.teams(captain_id);
create index if not exists idx_teams_game on public.teams(primary_game_id);

-- 1.5 team_members
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member'
    check (role in ('captain', 'co_captain', 'member', 'substitute')),
  joined_at timestamptz not null default now(),
  unique (team_id, user_id)
);

create index if not exists idx_team_members_user on public.team_members(user_id);

-- 1.6 team_invitations
create table if not exists public.team_invitations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  invited_user_id uuid not null references public.profiles(id) on delete cascade,
  invited_by uuid not null references public.profiles(id) on delete cascade,
  proposed_role text not null default 'member'
    check (proposed_role in ('co_captain', 'member', 'substitute')),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create unique index if not exists idx_unique_pending_team_invite
  on public.team_invitations(team_id, invited_user_id)
  where status = 'pending';
create index if not exists idx_team_invitations_invitee on public.team_invitations(invited_user_id, status);

-- 1.7 tournaments
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  game_id uuid not null references public.games(id) on delete restrict,
  created_by uuid references public.profiles(id) on delete set null,
  description text not null,
  rules text not null,
  banner_url text,
  format text not null
    check (format in ('single_elimination', 'double_elimination', 'round_robin', 'swiss', 'points')),
  registration_type text not null
    check (registration_type in ('solo', 'team', 'both')),
  team_size int not null default 1 check (team_size >= 1),
  eligibility text,
  prize_pool text not null,
  prize_distribution jsonb not null default '[]'::jsonb,
  registration_deadline timestamptz not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  max_slots int not null check (max_slots >= 2),
  requires_approval boolean not null default false,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'closed', 'live', 'completed', 'archived', 'cancelled')),
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tournaments_dates_valid check (ends_at >= starts_at and starts_at >= registration_deadline)
);

create index if not exists idx_tournaments_status on public.tournaments(status);
create index if not exists idx_tournaments_game on public.tournaments(game_id);
create index if not exists idx_tournaments_featured on public.tournaments(is_featured, starts_at);

-- 1.8 tournament_registrations
create table if not exists public.tournament_registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  team_id uuid references public.teams(id) on delete set null,
  roster_snapshot jsonb not null default '[]'::jsonb,
  status text not null default 'submitted'
    check (status in ('submitted', 'pending', 'approved', 'rejected', 'cancelled')),
  rejection_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_unique_active_user_registration
  on public.tournament_registrations(tournament_id, user_id)
  where team_id is null and status in ('submitted', 'pending', 'approved');

create unique index if not exists idx_unique_active_team_registration
  on public.tournament_registrations(tournament_id, team_id)
  where team_id is not null and status in ('submitted', 'pending', 'approved');

create index if not exists idx_registrations_tournament_status
  on public.tournament_registrations(tournament_id, status);
create index if not exists idx_registrations_user
  on public.tournament_registrations(user_id);

-- 1.9 matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete restrict,
  round_number int not null default 1 check (round_number >= 1),
  match_number int not null default 1 check (match_number >= 1),
  stage_name text not null default 'Round 1',
  participant_a_reg_id uuid references public.tournament_registrations(id) on delete set null,
  participant_b_reg_id uuid references public.tournament_registrations(id) on delete set null,
  winner_reg_id uuid references public.tournament_registrations(id) on delete set null,
  score_a int check (score_a is null or score_a >= 0),
  score_b int check (score_b is null or score_b >= 0),
  scheduled_at timestamptz not null,
  completed_at timestamptz,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'live', 'completed', 'cancelled')),
  result_notes text,
  updated_by uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_matches_tournament on public.matches(tournament_id, round_number, match_number);
create index if not exists idx_matches_status_sched on public.matches(status, scheduled_at);

-- 1.10 tournament_standings
create table if not exists public.tournament_standings (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  registration_id uuid not null references public.tournament_registrations(id) on delete cascade,
  matches_played int not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  points int not null default 0,
  placement int,
  updated_at timestamptz not null default now(),
  unique (tournament_id, registration_id)
);

create index if not exists idx_standings_tournament on public.tournament_standings(tournament_id, points desc);

-- 1.11 leaderboard_points
create table if not exists public.leaderboard_points (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  match_id uuid references public.matches(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  team_id uuid references public.teams(id) on delete cascade,
  points_awarded int not null default 0,
  is_win boolean not null default false,
  recorded_at timestamptz not null default now(),
  constraint leaderboard_entity_present check (user_id is not null or team_id is not null)
);

create index if not exists idx_leaderboard_recorded on public.leaderboard_points(recorded_at desc);
create index if not exists idx_leaderboard_game on public.leaderboard_points(game_id, recorded_at desc);
create index if not exists idx_leaderboard_user on public.leaderboard_points(user_id);
create index if not exists idx_leaderboard_team on public.leaderboard_points(team_id);

-- 1.12 news_posts
create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null default 'announcement'
    check (category in ('announcement', 'tournament_update', 'platform_news', 'rules_advisory')),
  summary text not null,
  content text not null,
  cover_url text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'unpublished')),
  author_id uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_news_status_published on public.news_posts(status, published_at desc);

-- 1.13 notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null
    check (type in ('registration', 'team_invite', 'match_schedule', 'match_result', 'announcement', 'account')),
  title text not null,
  message text not null,
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read on public.notifications(user_id, is_read, created_at desc);

-- 1.14 contact_messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_status on public.contact_messages(status, created_at desc);

-- 1.15 admin_audit_logs
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete restrict,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.admin_audit_logs(created_at desc);
create index if not exists idx_audit_logs_entity on public.admin_audit_logs(entity_type, entity_id);

-- ============================================================================
-- 2. UTILITY & ROLE HELPER FUNCTIONS + TRIGGERS
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and account_status = 'active'
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('admin', 'organizer', 'moderator')
      and account_status = 'active'
  );
$$;

-- Updated_at triggers
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_games_updated_at on public.games;
create trigger trg_games_updated_at before update on public.games
  for each row execute function public.set_updated_at();

drop trigger if exists trg_teams_updated_at on public.teams;
create trigger trg_teams_updated_at before update on public.teams
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tournaments_updated_at on public.tournaments;
create trigger trg_tournaments_updated_at before update on public.tournaments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_registrations_updated_at on public.tournament_registrations;
create trigger trg_registrations_updated_at before update on public.tournament_registrations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_matches_updated_at on public.matches;
create trigger trg_matches_updated_at before update on public.matches
  for each row execute function public.set_updated_at();

drop trigger if exists trg_standings_updated_at on public.tournament_standings;
create trigger trg_standings_updated_at before update on public.tournament_standings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_news_updated_at on public.news_posts;
create trigger trg_news_updated_at before update on public.news_posts
  for each row execute function public.set_updated_at();

-- Handle new auth.users signup locked strictly to role = 'player'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
  suffix_num int := 0;
begin
  base_username := lower(
    regexp_replace(
      coalesce(
        new.raw_user_meta_data ->> 'username',
        split_part(coalesce(new.email, 'player'), '@', 1)
      ),
      '[^a-z0-9_]',
      '',
      'g'
    )
  );

  if char_length(base_username) < 3 then
    base_username := 'player' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  base_username := substr(base_username, 1, 18);
  final_username := base_username;

  while exists (select 1 from public.profiles where username = final_username) loop
    suffix_num := suffix_num + 1;
    final_username := substr(base_username, 1, 18) || '_' || suffix_num::text;
  end loop;

  insert into public.profiles (
    id,
    username,
    email,
    full_name,
    gamer_tag,
    avatar_url,
    role,
    account_status
  ) values (
    new.id,
    final_username,
    coalesce(new.email, new.id::text || '@no-email.local'),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'gamer_tag', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'avatar_url', '')), ''),
    'player',
    'active'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Automatically assign team creator as captain in team_members
create or replace function public.handle_new_team()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.team_members (team_id, user_id, role)
  values (new.id, new.captain_id, 'captain')
  on conflict (team_id, user_id) do update set role = 'captain';
  return new;
end;
$$;

drop trigger if exists trg_teams_add_captain on public.teams;
create trigger trg_teams_add_captain
  after insert on public.teams
  for each row execute function public.handle_new_team();

-- ============================================================================
-- 3. TRANSACTIONAL RPCS
-- ============================================================================

-- 3.1 register_for_tournament(...)
create or replace function public.register_for_tournament(
  p_tournament_id uuid,
  p_team_id uuid default null
)
returns public.tournament_registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_tournament public.tournaments%rowtype;
  v_team public.teams%rowtype;
  v_member_role text;
  v_member_count int;
  v_filled_count int;
  v_roster jsonb;
  v_status text;
  v_reg public.tournament_registrations%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required to register.';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.account_status <> 'active' then
    raise exception 'Your account is not active or eligible to register.';
  end if;

  -- Lock tournament row to prevent concurrent over-capacity slots
  select * into v_tournament
  from public.tournaments
  where id = p_tournament_id
  for update;

  if not found then
    raise exception 'Tournament not found.';
  end if;

  if v_tournament.status <> 'published' then
    raise exception 'Registration is not open for this tournament.';
  end if;

  if v_tournament.registration_deadline <= now() then
    raise exception 'Registration deadline has passed.';
  end if;

  if p_team_id is null and v_tournament.registration_type = 'team' then
    raise exception 'This tournament requires a team entry.';
  end if;

  if p_team_id is not null and v_tournament.registration_type = 'solo' then
    raise exception 'This tournament only allows solo player entries.';
  end if;

  select count(*) into v_filled_count
  from public.tournament_registrations
  where tournament_id = p_tournament_id
    and status in ('submitted', 'pending', 'approved');

  if v_filled_count >= v_tournament.max_slots then
    raise exception 'Tournament capacity is full.';
  end if;

  if p_team_id is not null then
    select * into v_team from public.teams where id = p_team_id;
    if not found then
      raise exception 'Selected team not found.';
    end if;

    select role into v_member_role
    from public.team_members
    where team_id = p_team_id and user_id = v_uid;

    if v_member_role is null or v_member_role not in ('captain', 'co_captain') then
      raise exception 'Only team captains or co-captains can register a team.';
    end if;

    select count(*) into v_member_count
    from public.team_members
    where team_id = p_team_id;

    if v_member_count < v_tournament.team_size then
      raise exception 'Team roster requires at least % active members.', v_tournament.team_size;
    end if;

    if exists (
      select 1 from public.tournament_registrations
      where tournament_id = p_tournament_id
        and team_id = p_team_id
        and status in ('submitted', 'pending', 'approved')
    ) then
      raise exception 'This team is already registered in this tournament.';
    end if;

    -- Also block if any member of this team is already active on another registration for the same tournament
    if exists (
      select 1
      from public.tournament_registrations tr
      join public.team_members tm on tm.team_id = p_team_id
      where tr.tournament_id = p_tournament_id
        and tr.status in ('submitted', 'pending', 'approved')
        and (
          tr.user_id = tm.user_id
          or exists (
            select 1 from jsonb_array_elements(tr.roster_snapshot) as el
            where (el ->> 'user_id')::uuid = tm.user_id
          )
        )
    ) then
      raise exception 'One or more roster members already hold an active entry in this tournament.';
    end if;

    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_id', p.id,
          'username', p.username,
          'gamer_tag', p.gamer_tag,
          'role', tm.role
        )
        order by tm.joined_at asc
      ),
      '[]'::jsonb
    )
    into v_roster
    from public.team_members tm
    join public.profiles p on p.id = tm.user_id
    where tm.team_id = p_team_id;
  else
    if v_tournament.team_size > 1 then
      raise exception 'Solo entry is only permitted when required roster size is 1.';
    end if;

    if exists (
      select 1 from public.tournament_registrations
      where tournament_id = p_tournament_id
        and user_id = v_uid
        and status in ('submitted', 'pending', 'approved')
    ) then
      raise exception 'You already have an active registration for this tournament.';
    end if;

    v_roster := jsonb_build_array(
      jsonb_build_object(
        'user_id', v_profile.id,
        'username', v_profile.username,
        'gamer_tag', v_profile.gamer_tag,
        'role', 'solo'
      )
    );
  end if;

  v_status := case when v_tournament.requires_approval then 'pending' else 'approved' end;

  insert into public.tournament_registrations (
    tournament_id,
    user_id,
    team_id,
    roster_snapshot,
    status
  ) values (
    p_tournament_id,
    v_uid,
    p_team_id,
    v_roster,
    v_status
  )
  returning * into v_reg;

  insert into public.notifications (user_id, type, title, message, link_url)
  values (
    v_uid,
    'registration',
    case when v_status = 'approved' then 'Registration Approved' else 'Registration Pending Approval' end,
    case
      when v_status = 'approved'
        then format('Your slot in "%s" is confirmed.', v_tournament.title)
      else format('Your registration for "%s" has been submitted for organizer review.', v_tournament.title)
    end,
    '/tournaments/' || v_tournament.slug
  );

  return v_reg;
end;
$$;

-- 3.2 cancel_tournament_registration(...)
create or replace function public.cancel_tournament_registration(
  p_registration_id uuid
)
returns public.tournament_registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_reg public.tournament_registrations%rowtype;
  v_tournament public.tournaments%rowtype;
  v_is_team_leader boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_reg
  from public.tournament_registrations
  where id = p_registration_id
  for update;

  if not found then
    raise exception 'Registration not found.';
  end if;

  if v_reg.team_id is not null then
    select exists (
      select 1 from public.team_members
      where team_id = v_reg.team_id
        and user_id = v_uid
        and role in ('captain', 'co_captain')
    ) into v_is_team_leader;
  end if;

  if v_reg.user_id <> v_uid and not v_is_team_leader and not public.is_staff() then
    raise exception 'You are not authorized to cancel this registration.';
  end if;

  if v_reg.status in ('cancelled', 'rejected') then
    raise exception 'This registration is already closed.';
  end if;

  select * into v_tournament
  from public.tournaments
  where id = v_reg.tournament_id
  for update;

  if v_tournament.status <> 'published' or v_tournament.registration_deadline <= now() then
    raise exception 'Cancellations are locked after the registration deadline or once competition begins.';
  end if;

  update public.tournament_registrations
  set status = 'cancelled', updated_at = now()
  where id = p_registration_id
  returning * into v_reg;

  insert into public.notifications (user_id, type, title, message, link_url)
  values (
    v_reg.user_id,
    'registration',
    'Registration Cancelled',
    format('Your registration for "%s" has been cancelled.', v_tournament.title),
    '/tournaments/' || v_tournament.slug
  );

  return v_reg;
end;
$$;

-- 3.3 Team ownership transfer, safe leave & safe deletion RPCs
create or replace function public.transfer_team_ownership(
  p_team_id uuid,
  p_new_captain_id uuid
)
returns public.teams
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_team public.teams%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_team from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'Team not found.';
  end if;

  if v_team.captain_id <> v_uid then
    raise exception 'Only the current team captain can transfer ownership.';
  end if;

  if p_new_captain_id = v_uid then
    raise exception 'You are already the captain of this team.';
  end if;

  if not exists (
    select 1 from public.team_members
    where team_id = p_team_id and user_id = p_new_captain_id
  ) then
    raise exception 'Target user must be an active member of the team.';
  end if;

  update public.team_members
  set role = 'co_captain'
  where team_id = p_team_id and user_id = v_uid;

  update public.team_members
  set role = 'captain'
  where team_id = p_team_id and user_id = p_new_captain_id;

  update public.teams
  set captain_id = p_new_captain_id, updated_at = now()
  where id = p_team_id
  returning * into v_team;

  insert into public.notifications (user_id, type, title, message, link_url)
  values (
    p_new_captain_id,
    'team_invite',
    'Team Ownership Transferred',
    format('You are now the captain of %s [%s].', v_team.name, v_team.tag),
    '/teams/' || v_team.slug
  );

  return v_team;
end;
$$;

create or replace function public.leave_team_safely(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_team public.teams%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_team from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'Team not found.';
  end if;

  if v_team.captain_id = v_uid then
    raise exception 'Captains must transfer ownership to an active member or delete the team before leaving.';
  end if;

  delete from public.team_members
  where team_id = p_team_id and user_id = v_uid;
end;
$$;

create or replace function public.delete_team_safely(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_team public.teams%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_team from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'Team not found.';
  end if;

  if v_team.captain_id <> v_uid and not public.is_admin() then
    raise exception 'Only the team captain can delete this team.';
  end if;

  if exists (
    select 1
    from public.tournament_registrations tr
    join public.tournaments t on t.id = tr.tournament_id
    where tr.team_id = p_team_id
      and tr.status in ('submitted', 'pending', 'approved')
      and t.status in ('published', 'closed', 'live')
  ) then
    raise exception 'Cannot delete a team while it holds active approved or pending tournament entries.';
  end if;

  delete from public.teams where id = p_team_id;
end;
$$;

create or replace function public.respond_to_team_invitation(
  p_invitation_id uuid,
  p_accept boolean
)
returns public.team_invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.team_invitations%rowtype;
  v_team public.teams%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_inv
  from public.team_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'Invitation not found.';
  end if;

  if v_inv.invited_user_id <> v_uid then
    raise exception 'You can only respond to your own invitations.';
  end if;

  if v_inv.status <> 'pending' then
    raise exception 'This invitation has already been processed.';
  end if;

  select * into v_team from public.teams where id = v_inv.team_id;

  if p_accept then
    insert into public.team_members (team_id, user_id, role)
    values (v_inv.team_id, v_uid, v_inv.proposed_role)
    on conflict (team_id, user_id) do nothing;

    update public.team_invitations
    set status = 'accepted', responded_at = now()
    where id = p_invitation_id
    returning * into v_inv;

    insert into public.notifications (user_id, type, title, message, link_url)
    values (
      v_inv.invited_by,
      'team_invite',
      'Team Invitation Accepted',
      format('A player joined %s [%s].', v_team.name, v_team.tag),
      '/dashboard/teams'
    );
  else
    update public.team_invitations
    set status = 'declined', responded_at = now()
    where id = p_invitation_id
    returning * into v_inv;
  end if;

  return v_inv;
end;
$$;

-- 3.4 record_match_result(...) — updates match, standings, leaderboard_points & admin_audit_logs atomically
create or replace function public.record_match_result(
  p_match_id uuid,
  p_score_a int,
  p_score_b int,
  p_winner_reg_id uuid default null,
  p_status text default 'completed',
  p_result_notes text default null
)
returns public.matches
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_match public.matches%rowtype;
  v_old_snapshot jsonb;
  v_reg_a public.tournament_registrations%rowtype;
  v_reg_b public.tournament_registrations%rowtype;
  v_loser_reg_id uuid;
  v_member record;
  v_reg_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select role into v_actor_role
  from public.profiles
  where id = v_uid and account_status = 'active';

  if v_actor_role is null or v_actor_role not in ('admin', 'moderator', 'organizer') then
    raise exception 'Insufficient permissions to publish official match results.';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'Match not found.';
  end if;

  v_old_snapshot := jsonb_build_object(
    'score_a', v_match.score_a,
    'score_b', v_match.score_b,
    'winner_reg_id', v_match.winner_reg_id,
    'status', v_match.status
  );

  if p_status not in ('scheduled', 'live', 'completed', 'cancelled') then
    raise exception 'Invalid match status.';
  end if;

  if p_status = 'completed' then
    if v_match.participant_a_reg_id is null or v_match.participant_b_reg_id is null then
      raise exception 'Both participants must be assigned before completing a match.';
    end if;
    if p_winner_reg_id is null or (p_winner_reg_id <> v_match.participant_a_reg_id and p_winner_reg_id <> v_match.participant_b_reg_id) then
      raise exception 'Winner must match one of the assigned match participants.';
    end if;
  end if;

  update public.matches
  set
    score_a = p_score_a,
    score_b = p_score_b,
    winner_reg_id = case when p_status = 'completed' then p_winner_reg_id else null end,
    status = p_status,
    completed_at = case when p_status = 'completed' then coalesce(completed_at, now()) else null end,
    result_notes = p_result_notes,
    updated_by = v_uid,
    updated_at = now()
  where id = p_match_id
  returning * into v_match;

  -- Clear prior leaderboard points for this match to ensure idempotent result edits/overrides
  delete from public.leaderboard_points where match_id = p_match_id;

  if p_status = 'completed' then
    select * into v_reg_a from public.tournament_registrations where id = v_match.participant_a_reg_id;
    select * into v_reg_b from public.tournament_registrations where id = v_match.participant_b_reg_id;

    v_loser_reg_id := case
      when p_winner_reg_id = v_match.participant_a_reg_id then v_match.participant_b_reg_id
      else v_match.participant_a_reg_id
    end;

    -- Award leaderboard points to winning & participating entities (100 pts win, 25 pts participation)
    foreach v_reg_id in array array[v_match.participant_a_reg_id, v_match.participant_b_reg_id] loop
      if v_reg_id is not null then
        declare
          v_r public.tournament_registrations%rowtype;
          v_won boolean := (v_reg_id = p_winner_reg_id);
          v_pts int := case when v_reg_id = p_winner_reg_id then 100 else 25 end;
        begin
          select * into v_r from public.tournament_registrations where id = v_reg_id;
          if v_r.team_id is not null then
            insert into public.leaderboard_points (game_id, tournament_id, match_id, team_id, points_awarded, is_win)
            values (v_match.game_id, v_match.tournament_id, v_match.id, v_r.team_id, v_pts, v_won);

            for v_member in
              select (el ->> 'user_id')::uuid as member_id
              from jsonb_array_elements(v_r.roster_snapshot) as el
            loop
              insert into public.leaderboard_points (game_id, tournament_id, match_id, user_id, points_awarded, is_win)
              values (v_match.game_id, v_match.tournament_id, v_match.id, v_member.member_id, v_pts, v_won);
            end loop;
          else
            insert into public.leaderboard_points (game_id, tournament_id, match_id, user_id, points_awarded, is_win)
            values (v_match.game_id, v_match.tournament_id, v_match.id, v_r.user_id, v_pts, v_won);
          end if;
        end;
      end if;
    end loop;

    -- Recompute tournament_standings cleanly for both participants from completed tournament matches
    foreach v_reg_id in array array[v_match.participant_a_reg_id, v_match.participant_b_reg_id] loop
      if v_reg_id is not null then
        declare
          v_played int;
          v_wins int;
          v_losses int;
        begin
          select
            count(*),
            count(*) filter (where winner_reg_id = v_reg_id),
            count(*) filter (where winner_reg_id is not null and winner_reg_id <> v_reg_id)
          into v_played, v_wins, v_losses
          from public.matches
          where tournament_id = v_match.tournament_id
            and status = 'completed'
            and (participant_a_reg_id = v_reg_id or participant_b_reg_id = v_reg_id);

          insert into public.tournament_standings (
            tournament_id, registration_id, matches_played, wins, losses, points
          ) values (
            v_match.tournament_id, v_reg_id, v_played, v_wins, v_losses, (v_wins * 3 + v_losses * 1)
          )
          on conflict (tournament_id, registration_id) do update
          set
            matches_played = excluded.matches_played,
            wins = excluded.wins,
            losses = excluded.losses,
            points = excluded.points,
            updated_at = now();
        end;
      end if;
    end loop;

    -- Notify registrants
    insert into public.notifications (user_id, type, title, message, link_url)
    select distinct uid, 'match_result', 'Official Match Result Published',
      format('Official result recorded for %s (%s - %s).', v_match.stage_name, coalesce(p_score_a, 0), coalesce(p_score_b, 0)),
      '/matches/' || v_match.id::text
    from unnest(array[v_reg_a.user_id, v_reg_b.user_id]) as uid
    where uid is not null;
  end if;

  insert into public.admin_audit_logs (actor_id, actor_role, action, entity_type, entity_id, details)
  values (
    v_uid,
    v_actor_role,
    case when v_old_snapshot ->> 'status' = 'completed' then 'override_match_result' else 'record_match_result' end,
    'match',
    v_match.id,
    jsonb_build_object(
      'previous', v_old_snapshot,
      'updated', jsonb_build_object(
        'score_a', p_score_a,
        'score_b', p_score_b,
        'winner_reg_id', p_winner_reg_id,
        'status', p_status,
        'notes', p_result_notes
      )
    )
  );

  return v_match;
end;
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) & COLUMN GRANTS
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.player_game_ids enable row level security;
alter table public.games enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_invitations enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_registrations enable row level security;
alter table public.matches enable row level security;
alter table public.tournament_standings enable row level security;
alter table public.leaderboard_points enable row level security;
alter table public.news_posts enable row level security;
alter table public.notifications enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Column-level privacy guard: never allow anon/authenticated REST clients to query profiles.email directly
revoke all on public.profiles from anon, authenticated;
grant select (
  id, username, full_name, gamer_tag, avatar_url, bio,
  favorite_games, role, account_status, privacy_settings, created_at, updated_at
) on public.profiles to anon, authenticated;
grant update (
  username, full_name, gamer_tag, avatar_url, bio,
  favorite_games, privacy_settings, updated_at
) on public.profiles to authenticated;

-- profiles policies
create policy "profiles_public_select" on public.profiles
  for select using (true);

create policy "profiles_owner_update" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and account_status = (select p.account_status from public.profiles p where p.id = auth.uid())
  );

-- player_game_ids policies
create policy "player_game_ids_select" on public.player_game_ids
  for select using (true);

create policy "player_game_ids_owner_insert" on public.player_game_ids
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "player_game_ids_owner_update" on public.player_game_ids
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "player_game_ids_owner_delete" on public.player_game_ids
  for delete to authenticated
  using (auth.uid() = user_id);

-- games policies
create policy "games_public_select" on public.games
  for select using (is_active = true or public.is_staff());

create policy "games_admin_write" on public.games
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- teams policies
create policy "teams_public_select" on public.teams
  for select using (true);

create policy "teams_authenticated_insert" on public.teams
  for insert to authenticated
  with check (auth.uid() = captain_id);

create policy "teams_captain_update" on public.teams
  for update to authenticated
  using (auth.uid() = captain_id or public.is_admin())
  with check (auth.uid() = captain_id or public.is_admin());

create policy "teams_captain_delete" on public.teams
  for delete to authenticated
  using (public.is_admin());

-- team_members policies
create policy "team_members_public_select" on public.team_members
  for select using (true);

create policy "team_members_leader_write" on public.team_members
  for update to authenticated
  using (
    exists (
      select 1 from public.team_members tm
      where tm.team_id = team_members.team_id
        and tm.user_id = auth.uid()
        and tm.role in ('captain', 'co_captain')
    )
    and role <> 'captain'
  )
  with check (role in ('co_captain', 'member', 'substitute'));

create policy "team_members_leader_delete" on public.team_members
  for delete to authenticated
  using (
    (
      exists (
        select 1 from public.team_members tm
        where tm.team_id = team_members.team_id
          and tm.user_id = auth.uid()
          and tm.role in ('captain', 'co_captain')
      )
      and role <> 'captain'
    )
    or public.is_admin()
  );

-- team_invitations policies
create policy "team_invitations_scoped_select" on public.team_invitations
  for select to authenticated
  using (
    invited_user_id = auth.uid()
    or invited_by = auth.uid()
    or exists (
      select 1 from public.team_members tm
      where tm.team_id = team_invitations.team_id
        and tm.user_id = auth.uid()
        and tm.role in ('captain', 'co_captain')
    )
    or public.is_admin()
  );

create policy "team_invitations_leader_insert" on public.team_invitations
  for insert to authenticated
  with check (
    invited_by = auth.uid()
    and exists (
      select 1 from public.team_members tm
      where tm.team_id = team_invitations.team_id
        and tm.user_id = auth.uid()
        and tm.role in ('captain', 'co_captain')
    )
  );

create policy "team_invitations_leader_expire" on public.team_invitations
  for update to authenticated
  using (
    exists (
      select 1 from public.team_members tm
      where tm.team_id = team_invitations.team_id
        and tm.user_id = auth.uid()
        and tm.role in ('captain', 'co_captain')
    )
  )
  with check (status in ('expired'));

-- tournaments policies
create policy "tournaments_public_select" on public.tournaments
  for select using (status <> 'draft' or public.is_staff());

create policy "tournaments_staff_write" on public.tournaments
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- tournament_registrations policies
create policy "registrations_scoped_or_approved_select" on public.tournament_registrations
  for select using (
    status = 'approved'
    or user_id = auth.uid()
    or exists (
      select 1 from public.team_members tm
      where tm.team_id = tournament_registrations.team_id
        and tm.user_id = auth.uid()
    )
    or public.is_staff()
  );

-- matches, tournament_standings, leaderboard_points policies
create policy "matches_public_select" on public.matches
  for select using (true);

create policy "matches_staff_write" on public.matches
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "standings_public_select" on public.tournament_standings
  for select using (true);

create policy "standings_staff_write" on public.tournament_standings
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "leaderboard_public_select" on public.leaderboard_points
  for select using (true);

create policy "leaderboard_staff_write" on public.leaderboard_points
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- news_posts policies
create policy "news_public_select" on public.news_posts
  for select using (status = 'published' or public.is_staff());

create policy "news_admin_write" on public.news_posts
  for all to authenticated
  using (public.is_admin() or public.is_staff())
  with check (public.is_admin() or public.is_staff());

-- notifications policies
create policy "notifications_owner_select" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

create policy "notifications_owner_update" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- contact_messages policies
create policy "contact_public_insert" on public.contact_messages
  for insert with check (true);

create policy "contact_admin_select" on public.contact_messages
  for select to authenticated
  using (public.is_admin());

create policy "contact_admin_update" on public.contact_messages
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- admin_audit_logs policies (append-only; admin read only)
create policy "audit_logs_admin_select" on public.admin_audit_logs
  for select to authenticated
  using (public.is_admin());

-- ============================================================================
-- 5. SUPABASE STORAGE BUCKETS & POLICIES
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
  ('team-logos', 'team-logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
  ('game-assets', 'game-assets', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('tournament-banners', 'tournament-banners', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('news-images', 'news-images', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Public read for all platform asset buckets
create policy "public_read_platform_buckets" on storage.objects
  for select using (
    bucket_id in ('avatars', 'team-logos', 'game-assets', 'tournament-banners', 'news-images')
  );

-- avatars: authenticated users write only inside /{user_id}/*
create policy "avatars_owner_write" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- team-logos: authenticated team captains upload/update inside /{team_id}/*
create policy "team_logos_captain_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'team-logos'
    and exists (
      select 1 from public.teams
      where id::text = (storage.foldername(name))[1]
        and captain_id = auth.uid()
    )
  );

create policy "team_logos_captain_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'team-logos'
    and exists (
      select 1 from public.teams
      where id::text = (storage.foldername(name))[1]
        and captain_id = auth.uid()
    )
  );

-- game-assets, tournament-banners, news-images: admin/staff write
create policy "admin_media_insert" on storage.objects
  for insert to authenticated
  with check (
    (bucket_id in ('game-assets', 'news-images') and public.is_admin())
    or (bucket_id = 'tournament-banners' and public.is_staff())
  );

create policy "admin_media_update" on storage.objects
  for update to authenticated
  using (
    (bucket_id in ('game-assets', 'news-images') and public.is_admin())
    or (bucket_id = 'tournament-banners' and public.is_staff())
  );

create policy "admin_media_delete" on storage.objects
  for delete to authenticated
  using (
    (bucket_id in ('game-assets', 'news-images') and public.is_admin())
    or (bucket_id = 'tournament-banners' and public.is_staff())
  );
