# E-SPORT X — API Reference

All mutating endpoints enforce:
1. Same-origin verification (`verifySameOrigin`)
2. Zod payload validation (`lib/validators/*`)
3. Server-side authentication & RBAC guards (`lib/auth/guards.ts`)
4. Sliding-window rate limiting on sensitive routes (`lib/rate-limit.ts`)

---

## Public & Auth Endpoints

### `POST /api/contact`
- **Auth:** Public (attaches `user_id` if signed in)
- **Rate Limit:** 5 requests / 10 minutes per IP
- **Body:** `{ name, email, subject, message }`
- **Behavior:** Inserts ticket into `contact_messages` with `status = 'open'`.

### `GET /api/leaderboards`
- **Auth:** Public
- **Query Params:** `entity` (`player` | `team`), `window` (`overall` | `weekly` | `monthly`), `game` (slug or `all`), `q` (search), `limit` (1–100)
- **Behavior:** Computes ranked standings dynamically from `leaderboard_points` respecting player privacy settings.

### `GET /auth/callback`
- **Auth:** Supabase PKCE OAuth / Email Verification / Password Reset callback
- **Behavior:** Exchanges `code` for session and redirects safely to internal `next` path.

### `POST /api/auth/logout`
- **Auth:** Authenticated / Any
- **Behavior:** Signs out Supabase session and sets `Clear-Site-Data: "cookies"`.

---

## Player & Team Endpoints (`requireApiUser()`)

### `PATCH /api/profile`
- **Body (Profile mode):** `{ username, full_name, gamer_tag, bio, avatar_url, favorite_games }`
- **Body (Privacy mode):** `{ mode: 'privacy', privacy_settings: { show_stats, show_history, allow_team_invites } }`
- **Security:** Explicitly blocks modifying `role` or `account_status`; enforces username uniqueness.

### `POST /api/profile/game-ids` & `DELETE /api/profile/game-ids?id=<uuid>`
- **Body (`POST`):** `{ game_id, in_game_name, in_game_id, region }`
- **Behavior:** Upserts or removes per-game competitive identifiers scoped strictly to `auth.uid()`.

### `POST /api/teams`
- **Body:** `{ name, tag, primary_game_id?, description? }`
- **Behavior:** Creates team with unique slug and triggers `handle_new_team()` to assign creator as `'captain'`.

### `PATCH /api/teams/[id]` & `DELETE /api/teams/[id]`
- **Auth:** Team captain only (`DELETE` calls `delete_team_safely` RPC, blocking deletion while active tournament entries exist).

### `POST /api/teams/[id]/invite`
- **Auth:** Team captain or co-captain
- **Body:** `{ identifier, proposed_role }`
- **Behavior:** Looks up player by `username` or `gamer_tag`, checks `privacy_settings.allow_team_invites`, creates `team_invitations` row and notification.

### `PATCH /api/teams/[id]/members` & `DELETE /api/teams/[id]/members`
- **`PATCH`:** Captain updates member role (`co_captain`, `member`, `substitute`).
- **`DELETE`:** Self-leave calls `leave_team_safely` RPC (blocks captains); leader removal validates hierarchy.

### `POST /api/teams/[id]/transfer`
- **Auth:** Current team captain
- **Body:** `{ newCaptainId }`
- **Behavior:** Calls `transfer_team_ownership` RPC atomically.

### `POST /api/teams/invitations/[id]`
- **Auth:** Invited player
- **Body:** `{ accept: boolean }`
- **Behavior:** Calls `respond_to_team_invitation` RPC.

### `POST /api/registrations`
- **Auth:** Active authenticated user
- **Body:** `{ tournamentId, teamId? }`
- **Behavior:** Calls transactional `register_for_tournament` RPC with `FOR UPDATE` row lock validating status, deadline, capacity, roster size, and duplicate entries.

### `POST /api/registrations/[id]/cancel`
- **Auth:** Registrant or team leader
- **Behavior:** Calls `cancel_tournament_registration` RPC before registration deadline/lock.

### `GET /api/notifications` & `PATCH /api/notifications`
- **Auth:** Authenticated user (strictly own notifications)
- **Behavior:** Fetches unread count + notifications or marks single/all notifications as read.

---

## Admin & Staff Endpoints (`requireApiStaff(...)`)

- `PATCH /api/admin/users/[id]` (**Admin only**) — Updates `role` / `account_status` (prevents self-demotion/self-ban) + writes `admin_audit_logs` + notifies user.
- `POST /api/admin/games` & `PATCH`/`DELETE /api/admin/games/[id]` (**Admin only**) — Game catalog CRUD + `admin_audit_logs`.
- `POST /api/admin/tournaments` & `PATCH /api/admin/tournaments/[id]` (**Admin / Organizer**) & `DELETE /api/admin/tournaments/[id]` (**Admin only**) — Tournament CRUD/lifecycle + `admin_audit_logs`.
- `PATCH /api/admin/tournaments/[id]/registrations/[regId]` (**Admin / Organizer / Moderator**) — Approve/reject/cancel registration + notification + `admin_audit_logs`.
- `POST /api/admin/tournaments/[id]/bracket` (**Admin / Organizer**) — Initializes Round 1 matches & zeroed standings from approved entries without inventing results + `admin_audit_logs`.
- `POST /api/admin/matches` & `PATCH`/`DELETE /api/admin/matches/[id]` (**Admin / Organizer / Moderator**) — Match scheduling + notifications + `admin_audit_logs`.
- `POST /api/admin/matches/[id]/result` (**Admin / Organizer / Moderator**) — Calls transactional `record_match_result` RPC updating match scores/winner, tournament standings, `leaderboard_points`, notifications, and immutable `admin_audit_logs`.
- `POST /api/admin/news` & `PATCH`/`DELETE /api/admin/news/[id]` (**Admin only**) — News CMS CRUD + `admin_audit_logs`.
- `PATCH /api/admin/support/[id]` (**Admin only**) — Contact ticket status updates + `admin_audit_logs`.
