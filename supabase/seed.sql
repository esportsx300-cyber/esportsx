-- ============================================================================
-- E-SPORT X — Removable Demo Seed Data (is_demo = true)
-- Run after 001_initial_schema.sql in Supabase SQL Editor.
-- See the cleanup section at the bottom before production launch.
-- ============================================================================

begin;

-- 1. Seed Core Game Catalog (BGMI, Valorant, Free Fire, Call of Duty, Fortnite)
insert into public.games (
  name, slug, short_code, genre, description, game_info,
  cover_url, icon_url, default_team_size, supported_formats,
  is_active, sort_order, is_demo
) values
(
  'BGMI',
  'bgmi',
  'BGMI',
  'Battle Royale',
  'Battlegrounds Mobile India squad survival circuit featuring point-based lobbies and multi-stage finals.',
  E'## Competitive Format & Lobby Rules\n\n- **Standard Squad Size:** 4 active players (+1 optional substitute on team roster).\n- **Point Matrix:** Placement points + 1 point per verified elimination.\n- **Device Integrity:** Mobile/tablet only; emulators and unauthorized overlays result in immediate disqualification.',
  '/images/games/bgmi.jpg',
  '/images/games/bgmi.jpg',
  4,
  array['points', 'round_robin'],
  true,
  1,
  true
),
(
  'Valorant',
  'valorant',
  'VAL',
  'Tactical 5v5',
  'Precision 5v5 tactical shooter series featuring Best-of-3 elimination brackets and official map vetoes.',
  E'## Competitive Format & Match Settings\n\n- **Standard Roster:** 5 players per match.\n- **Server Rules:** Tournament mode ON, Overtime Win-by-Two enabled.\n- **Veto Process:** Higher seed selects Side/Ban priority in Round 1.',
  '/images/games/valorant.jpg',
  '/images/games/valorant.jpg',
  5,
  array['single_elimination', 'double_elimination', 'swiss'],
  true,
  2,
  true
),
(
  'Free Fire',
  'free-fire',
  'FF',
  'Battle Royale',
  'High-tempo Clash Squad and Battle Royale survival cups built for fast regional qualifiers.',
  E'## Clash Squad & BR Rules\n\n- **Squad Size:** 4 players per lineup.\n- **Lobby Check-in:** Captains must confirm room credentials 15 minutes before scheduled drop.',
  '/images/games/free-fire.jpg',
  '/images/games/free-fire.jpg',
  4,
  array['points', 'single_elimination'],
  true,
  3,
  true
),
(
  'Call of Duty',
  'call-of-duty',
  'COD',
  'Competitive FPS',
  'Competitive Hardpoint, Search & Destroy, and Control circuits across organized bracket stages.',
  E'## Competitive CDL-Style Ruleset\n\n- **Team Size:** 4v4 standard competitive play (or 1v1 Gunfight cups).\n- **Restrictions:** Official competitive weapon & attachment GA list applies.',
  '/images/games/call-of-duty.jpg',
  '/images/games/call-of-duty.jpg',
  4,
  array['single_elimination', 'double_elimination', 'round_robin'],
  true,
  4,
  true
),
(
  'Fortnite',
  'fortnite',
  'FN',
  'Zero Build / BR',
  'Solo, Duo, and Squad competitive cups scored via placement consistency and elimination points.',
  E'## Cup Scoring Matrix\n\n- **Victory Royale:** 25 Points\n- **Top 5 Placement:** 12 Points\n- **Eliminations:** 2 Points each in custom private lobbies.',
  '/images/games/fortnite.jpg',
  '/images/games/fortnite.jpg',
  2,
  array['points', 'single_elimination'],
  true,
  5,
  true
),
(
  'Counter-Strike 2',
  'counter-strike-2',
  'CS2',
  'Tactical 5v5',
  'Classic 5v5 bomb-defusal competitive tactical shooter featuring Premier map bans and Best-of-3 elimination series.',
  E'## Competitive MR12 Format\n\n- **Standard Roster:** 5 players per lineup (+1 substitute).\n- **Match Rules:** MR12 overtime enabled; knife round decides starting side.\n- **Anti-Cheat:** Verified SteamID64 required before bracket check-in.',
  '/images/games/counter-strike-2.jpg',
  '/images/games/counter-strike-2.jpg',
  5,
  array['single_elimination', 'double_elimination', 'swiss'],
  true,
  6,
  true
),
(
  'League of Legends',
  'league-of-legends',
  'LOL',
  'Competitive MOBA',
  '5v5 Summoner Rift strategic draft brackets featuring Tournament Draft lobby codes and Best-of-3 knockout rounds.',
  E'## Summoner Rift Draft Rules\n\n- **Roster:** 5 players covering Top, Jungle, Mid, Bot, Support.\n- **Lobby Format:** Tournament Draft mode; 10-minute pre-match lobby check-in.',
  '/images/games/league-of-legends.svg',
  '/images/games/league-of-legends.svg',
  5,
  array['single_elimination', 'double_elimination', 'round_robin'],
  true,
  7,
  true
),
(
  'Rocket League',
  'rocket-league',
  'RL',
  '3v3 Arena Sports',
  'High-octane 3v3 supersonic soccar circuits with Best-of-5 group play and Best-of-7 championship finals.',
  E'## 3v3 Soccar Rules\n\n- **Team Size:** 3 active starters per match.\n- **Match Settings:** Standard 5-minute regulation, DFH Stadium / Mannfield rotation.',
  '/images/games/rocket-league.jpg',
  '/images/games/rocket-league.jpg',
  3,
  array['single_elimination', 'double_elimination', 'round_robin'],
  true,
  8,
  true
),
(
  'Apex Legends',
  'apex-legends',
  'APEX',
  'Hero Battle Royale',
  'Trios competitive battle royale circuit scored on placement multipliers and verified squad eliminations.',
  E'## Trios Scoring Matrix\n\n- **Squad Size:** 3 active competitors per trio.\n- **Scoring:** ALGS-style placement + 1 point per kill across 6-match custom lobbies.',
  '/images/games/apex-legends.jpg',
  '/images/games/apex-legends.jpg',
  3,
  array['points', 'single_elimination'],
  true,
  9,
  true
)
on conflict (slug) do nothing;

-- 2. Seed Demo Tournaments (marked is_demo = true)
insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'E-SPORT X Valorant Vanguard Open',
  'valorant-vanguard-open',
  g.id,
  'Flagship 5v5 single-elimination qualifier feeding into the seasonal Premier Standings.',
  E'### Eligibility & Roster Lock\n- Every player must bind a valid Riot ID in Profile Settings.\n- Teams must contain at least 5 active members prior to submitting.\n- Captains lock roster snapshots on entry.\n\n### Match Protocol\n- Best-of-1 through Quarterfinals, Best-of-3 Semifinals & Grand Final.\n- 10-minute forfeit timer from scheduled match time.',
  '/images/games/valorant.jpg',
  'single_elimination',
  'team',
  5,
  'Active E-SPORT X account with linked Valorant Riot ID.',
  '$5,000',
  '[{"place":"1st Place","reward":"$2,750"},{"place":"2nd Place","reward":"$1,250"},{"place":"3rd-4th Place","reward":"$500 each"}]'::jsonb,
  now() + interval '10 days',
  now() + interval '11 days',
  now() + interval '14 days',
  32,
  true,
  'published',
  true,
  true
from public.games g where g.slug = 'valorant'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'BGMI Pro Squad Series — Qualifier 1',
  'bgmi-pro-squad-qualifier-1',
  g.id,
  'Multi-lobby Battle Royale squad series scored on placement and verified eliminations.',
  E'### Lobby Regulations\n- 4-player squads required; mobile devices only.\n- Custom room ID & password distributed via Match Center 15 minutes pre-drop.\n- Screenshots of end-of-match scoreboards must be retained for 48 hours.',
  '/images/games/bgmi.jpg',
  'points',
  'team',
  4,
  'Active squad of 4 players with linked BGMI UID.',
  '$3,500',
  '[{"place":"1st Squad","reward":"$2,000"},{"place":"2nd Squad","reward":"$1,000"},{"place":"3rd Squad","reward":"$500"}]'::jsonb,
  now() + interval '7 days',
  now() + interval '8 days',
  now() + interval '10 days',
  24,
  false,
  'published',
  true,
  true
from public.games g where g.slug = 'bgmi'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'Call of Duty 1v1 Gunfight Gauntlet',
  'cod-1v1-gunfight-gauntlet',
  g.id,
  'Fast-paced solo elimination gauntlet testing pure aim, movement, and clutch composure.',
  E'### Solo Duel Rules\n- Standard 1v1 Gunfight ruleset, first to 6 rounds.\n- Crossplay enabled; controllers and mouse/keyboard permitted.\n- No restricted equipment or exploits.',
  '/images/games/call-of-duty.jpg',
  'single_elimination',
  'solo',
  1,
  'Open to all active solo competitors.',
  '$1,000',
  '[{"place":"Champion","reward":"$600"},{"place":"Runner-Up","reward":"$250"},{"place":"Semifinalists","reward":"$75 each"}]'::jsonb,
  now() + interval '5 days',
  now() + interval '6 days',
  now() + interval '7 days',
  64,
  false,
  'published',
  true,
  true
from public.games g where g.slug = 'call-of-duty'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'Fortnite Zero Build Solo Cup',
  'fortnite-zero-build-solo-cup',
  g.id,
  'Solo Zero Build cup featuring 4 scheduled custom lobby drops and automated standings.',
  E'### Solo Cup Format\n- 4 consecutive matches on official E-SPORT X custom key.\n- Cumulative placement + elimination points decide final standings.',
  '/images/games/fortnite.jpg',
  'points',
  'solo',
  1,
  'Linked Epic ID required prior to check-in.',
  '$1,500',
  '[{"place":"1st Place","reward":"$800"},{"place":"2nd Place","reward":"$450"},{"place":"3rd Place","reward":"$250"}]'::jsonb,
  now() + interval '12 days',
  now() + interval '13 days',
  now() + interval '14 days',
  100,
  false,
  'published',
  false,
  true
from public.games g where g.slug = 'fortnite'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'Free Fire Clash Squad Invitational',
  'free-fire-clash-squad-invitational',
  g.id,
  'Weekend double-elimination Clash Squad bracket for verified 4-player teams.',
  E'### Clash Squad Settings\n- Default competitive Clash Squad presets.\n- No character skill restrictions except banned seasonal items noted by admins.',
  '/images/games/free-fire.jpg',
  'double_elimination',
  'team',
  4,
  'Verified 4-member team with Free Fire UIDs.',
  '$2,000',
  '[{"place":"1st Place","reward":"$1,200"},{"place":"2nd Place","reward":"$550"},{"place":"3rd Place","reward":"$250"}]'::jsonb,
  now() + interval '15 days',
  now() + interval '16 days',
  now() + interval '18 days',
  16,
  true,
  'published',
  false,
  true
from public.games g where g.slug = 'free-fire'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'CS2 Obsidian Premier 5v5 Open',
  'cs2-obsidian-premier-open',
  g.id,
  'Official 5v5 single-elimination tactical Counter-Strike 2 bracket with MR12 rules and knife-for-side.',
  E'### Tournament Rules\n- 5 players required on team roster prior to deadline.\n- SteamID64 must be linked under Profile Settings.\n- Standard Premier 7-map veto prior to server launch.',
  '/images/games/counter-strike-2.jpg',
  'single_elimination',
  'team',
  5,
  'Verified 5-player roster with linked SteamID64.',
  '$4,000',
  '[{"place":"1st Place","reward":"$2,200"},{"place":"2nd Place","reward":"$1,100"},{"place":"3rd-4th Place","reward":"$350 each"}]'::jsonb,
  now() + interval '9 days',
  now() + interval '10 days',
  now() + interval '13 days',
  32,
  false,
  'published',
  true,
  true
from public.games g where g.slug = 'counter-strike-2'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'Rocket League Supersonic 3v3 Cup',
  'rocket-league-supersonic-3v3-cup',
  g.id,
  'Fast-paced 3v3 aerial arena double-elimination series featuring cross-platform private lobbies.',
  E'### 3v3 Rules\n- Cross-platform play enabled.\n- Best-of-5 upper/lower rounds; Best-of-7 Grand Final.',
  '/images/games/rocket-league.jpg',
  'double_elimination',
  'team',
  3,
  'Verified 3-player squad with Epic/Steam tag linked.',
  '$2,500',
  '[{"place":"1st Place","reward":"$1,500"},{"place":"2nd Place","reward":"$650"},{"place":"3rd Place","reward":"$350"}]'::jsonb,
  now() + interval '6 days',
  now() + interval '7 days',
  now() + interval '9 days',
  32,
  false,
  'published',
  true,
  true
from public.games g where g.slug = 'rocket-league'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'Apex Legends Canyon Trios Gauntlet',
  'apex-legends-canyon-trios-gauntlet',
  g.id,
  'Six-game custom private lobby points circuit for competitive 3-player squads.',
  E'### Lobby Scoring\n- 1st: 12 pts, 2nd: 9 pts, 3rd: 7 pts + 1 pt per elimination.\n- Match Point threshold format active in Finals lobby.',
  '/images/games/apex-legends.jpg',
  'points',
  'team',
  3,
  'Verified 3-player trio.',
  '$3,000',
  '[{"place":"1st Trio","reward":"$1,800"},{"place":"2nd Trio","reward":"$800"},{"place":"3rd Trio","reward":"$400"}]'::jsonb,
  now() + interval '11 days',
  now() + interval '12 days',
  now() + interval '14 days',
  20,
  false,
  'published',
  false,
  true
from public.games g where g.slug = 'apex-legends'
on conflict (slug) do nothing;

insert into public.tournaments (
  title, slug, game_id, description, rules, banner_url,
  format, registration_type, team_size, eligibility,
  prize_pool, prize_distribution,
  registration_deadline, starts_at, ends_at,
  max_slots, requires_approval, status, is_featured, is_demo
)
select
  'League of Legends Nexus Draft Clash',
  'lol-nexus-draft-clash',
  g.id,
  'Competitive 5v5 Summoner Rift round-robin split leading into top-4 elimination playoffs.',
  E'### Draft Protocol\n- Tournament Draft lobby codes posted in Match Center.\n- 10 minutes grace window per scheduled series.',
  '/images/games/league-of-legends.svg',
  'round_robin',
  'team',
  5,
  'Full 5-player roster with Riot Summoner ID.',
  '$4,500',
  '[{"place":"1st Team","reward":"$2,500"},{"place":"2nd Team","reward":"$1,300"},{"place":"3rd Team","reward":"$700"}]'::jsonb,
  now() + interval '13 days',
  now() + interval '14 days',
  now() + interval '17 days',
  16,
  true,
  'published',
  false,
  true
from public.games g where g.slug = 'league-of-legends'
on conflict (slug) do nothing;

-- 3. Seed Demo News & Announcements (marked is_demo = true)
insert into public.news_posts (
  title, slug, category, summary, content, cover_url, status, published_at, is_demo
) values
(
  'E-SPORT X Competitive Season 1 Schedule & Leaderboard Formula',
  'esport-x-season-1-schedule-and-leaderboard-formula',
  'announcement',
  'Official breakdown of how verified tournament match wins and participation feed Overall, Weekly, and Monthly rankings.',
  E'## Official Seasonal Scoring\n\nEvery verified match result recorded in E-SPORT X Match Center updates both tournament standings and global leaderboards:\n\n- **Match Win:** +100 Leaderboard Points\n- **Match Participation:** +25 Leaderboard Points\n\nAll points carry timestamps enabling auditable **Overall**, **Weekly**, and **Monthly** competitive ladders.',
  '/images/hero-arena.jpg',
  'published',
  now() - interval '2 days',
  true
),
(
  'Roster Lock & Team Captain Transfer Policy Update',
  'roster-lock-and-captain-transfer-policy',
  'rules_advisory',
  'New safeguards ensure team rosters snapshot atomically upon tournament entry and prevent orphaned active squads.',
  E'## Roster Integrity Guarantees\n\nTo eliminate mid-bracket roster manipulation, E-SPORT X now captures an immutable roster snapshot when a captain submits a team registration.\n\nAdditionally, captains cannot leave or disband a team while active pending or approved tournament entries remain live without first transferring captain ownership.',
  '/images/games/valorant.jpg',
  'published',
  now() - interval '1 day',
  true
),
(
  'Valorant Vanguard Open Registration Now Live',
  'valorant-vanguard-open-registration-live',
  'tournament_update',
  '32-team single-elimination bracket opens for 5v5 verified squads with a $5,000 prize pool.',
  E'## Prepare Your Five-Stack\n\nCaptains and co-captains can now register eligible 5-player squads directly from the **Valorant Vanguard Open** tournament page. Make sure every roster member links their Riot ID inside Profile Settings before lock.',
  '/images/games/valorant.jpg',
  'published',
  now() - interval '12 hours',
  true
)
on conflict (slug) do nothing;

commit;

-- ============================================================================
-- CLEANUP QUERY BEFORE PRODUCTION LAUNCH
-- To remove ALL demo records cleanly while keeping real user/admin data:
--
-- begin;
-- delete from public.matches where is_demo = true;
-- delete from public.news_posts where is_demo = true;
-- delete from public.tournaments where is_demo = true;
-- delete from public.teams where is_demo = true;
-- delete from auth.users where email like '%@demo.esportx.local';
-- -- Optional: keep core games catalog by flipping is_demo = false instead of deleting:
-- -- update public.games set is_demo = false where is_demo = true;
-- delete from public.games where is_demo = true;
-- commit;
-- ============================================================================
