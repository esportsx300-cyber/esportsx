# E-SPORT X — Competitive Gaming & Esports Platform

Production-grade competitive gaming and esports platform built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Lucide Icons**, **Recharts**, **Zod**, and **Supabase** (PostgreSQL + Auth + Storage + Row Level Security).

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and supply your Supabase project credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Your Supabase Project `anon` public key
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only `service_role` key (never exposed to browser)
- `NEXT_PUBLIC_SITE_URL` — Canonical URL (e.g. `http://localhost:3000` locally, your Vercel domain in production)
- `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` — Set `true` only after configuring Google OAuth in Supabase Auth Providers
- `EMAIL_PROVIDER_API_KEY` & `EMAIL_FROM` — Optional verified email provider credentials (never fakes delivery when unset)

### 3. Apply Database Schema, RLS, RPCs & Storage Buckets
Run the complete SQL migration in your Supabase Dashboard SQL Editor (or via Supabase CLI):
- [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)

### 4. Optional: Seed Removable Demo Content
To populate sample games (`BGMI`, `Valorant`, `Free Fire`, `Call of Duty`, `Fortnite`), demo tournaments, and demo news posts (all tagged `is_demo = true`):
- Run [`supabase/seed.sql`](supabase/seed.sql) in the Supabase SQL Editor.
- Before launching to production, run the documented cleanup SQL at the bottom of `supabase/seed.sql` to remove all demo records cleanly.

### 5. Promote Your First Admin Account
See [`docs/ADMIN_SETUP.md`](docs/ADMIN_SETUP.md) for the safe SQL command to promote a registered user to `role = 'admin'`. Admin access is never available via public signup.

### 6. Run Locally
```bash
npm run dev
```

---

## Verification & Quality Commands
```bash
npx tsc --noEmit
npm run lint
npm run build
node --test tests/platform.test.ts
```

---

## Row Level Security (RLS) Overview
- **`profiles` & `player_game_ids`**: Public queries expose only non-sensitive profile columns (`email` is blocked at the PostgreSQL column-grant layer for `anon`/`authenticated`). Players can update only their own non-privileged profile fields (`role` and `account_status` cannot be escalated via client updates).
- **`games`, non-draft `tournaments`, `matches`, `tournament_standings`, `leaderboard_points`, published `news_posts`, `teams`**: Publicly readable; writes restricted to staff/admins (or team captains for own team details).
- **`tournament_registrations` & `team_invitations`**: Scoped to owner, team captain/members/invitees, or staff (plus approved participant rosters on tournament pages). Mutations run inside PostgreSQL transactional RPCs (`register_for_tournament`, `cancel_tournament_registration`, `respond_to_team_invitation`, `transfer_team_ownership`, `leave_team_safely`, `delete_team_safely`, `record_match_result`).
- **`notifications`**: Users can read and mark-as-read only their own rows; creation happens server-side.
- **`admin_audit_logs` & `contact_messages`**: Admin-only read/management (`admin_audit_logs` is append-only).

---

## Vercel Deployment Steps
1. Push repository to GitHub/GitLab/Bitbucket and import into Vercel.
2. Add all variables from `.env.example` into Vercel Project Environment Variables (`NEXT_PUBLIC_SITE_URL` set to your `https://...` production domain).
3. Ensure Supabase Auth URL Configuration includes `https://your-domain.vercel.app/auth/callback` in Redirect URLs.
4. Deploy with the standard Next.js preset (`npm run build`).

---

## Project Documentation
- API Reference: [`docs/API.md`](docs/API.md)
- Admin & RBAC Setup: [`docs/ADMIN_SETUP.md`](docs/ADMIN_SETUP.md)
