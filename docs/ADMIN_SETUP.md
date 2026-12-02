# E-SPORT X — Admin Setup & Operations Guide

## 1. Safe Initial Admin Creation

Public signup (`/auth/signup`) **always locks** new accounts to `role = 'player'` inside the `handle_new_user()` PostgreSQL trigger, ignoring any client-supplied role metadata.

To create your first Administrator:
1. Sign up normally through `/auth/signup` and verify your email address.
2. Open your **Supabase Dashboard → SQL Editor** and execute:

```sql
update public.profiles
set role = 'admin'
where email = 'your-admin-email@example.com';
```

3. Verify the update:
```sql
select id, username, email, role, account_status
from public.profiles
where role = 'admin';
```

4. Sign out and sign back in (or refresh `/admin`) to access the isolated Admin Console at `/admin`.

---

## 2. Role-Based Access Control (RBAC) Matrix

| Role | Public Site & Player Dashboard | Tournaments & Matches Ops | Users, Games, News, Analytics, Audit, Support |
| --- | --- | --- | --- |
| `player` | Yes | No | No |
| `organizer` | Yes | Yes (create/manage tournaments, approvals, brackets, matches) | No |
| `moderator` | Yes | Scoped (approve registrations, schedule/publish match results) | No |
| `admin` | Yes | Full Access | Full Access |

Administrators can promote or demote other accounts in `/admin/users`. Server-side guards block self-demotion and self-suspension.

---

## 3. Supabase Auth & Google OAuth Setup

1. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to your site origin (`http://localhost:3000` or your Vercel production URL).
   - Add `<SITE_URL>/auth/callback` to **Redirect URLs**.
2. **Google Sign-In (Optional):**
   - Enable Google under **Authentication → Providers → Google** with your Google OAuth Client ID and Secret.
   - Set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` in `.env.local` / Vercel.
   - Leave `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false` if Google OAuth is not configured; the Google button will remain hidden.

---

## 4. Storage Buckets

Created automatically by `supabase/migrations/001_initial_schema.sql`:
- `avatars` (2 MB, PNG/JPEG/WebP — authenticated write inside `/{user_id}/*`)
- `team-logos` (2 MB, PNG/JPEG/WebP — authenticated captain write inside `/{team_id}/*`)
- `game-assets` (5 MB, PNG/JPEG/WebP/SVG — admin write)
- `tournament-banners` (5 MB, PNG/JPEG/WebP — admin/organizer write)
- `news-images` (5 MB, PNG/JPEG/WebP — admin write)

---

## 5. Removing Demo Seed Data Before Production Launch

All sample data inserted by `supabase/seed.sql` carries `is_demo = true`. To remove demo records before going live:

```sql
begin;
delete from public.matches where is_demo = true;
delete from public.news_posts where is_demo = true;
delete from public.tournaments where is_demo = true;
delete from public.teams where is_demo = true;
-- Keep core games catalog if desired:
update public.games set is_demo = false where is_demo = true;
-- Or delete demo games too:
-- delete from public.games where is_demo = true;
commit;
```
