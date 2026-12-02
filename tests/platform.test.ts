import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from '../lib/validators/auth.ts';
import {
  playerGameIdSchema,
  privacySettingsSchema,
  profileUpdateSchema,
} from '../lib/validators/profile.ts';
import {
  createTeamSchema,
  invitePlayerSchema,
  registrationCreateSchema,
} from '../lib/validators/teams.ts';
import {
  adminGameSchema,
  adminMatchResultSchema,
  adminTournamentSchema,
  adminUserUpdateSchema,
} from '../lib/validators/admin.ts';
import { contactMessageSchema } from '../lib/validators/public.ts';
import { getSiteUrl } from '../lib/supabase/config.ts';
import { checkRateLimit, verifySameOrigin } from '../lib/rate-limit.ts';
import { isSafeUrl, slugify } from '../lib/utils.ts';

const ROOT = process.cwd();

test('Auth validators enforce password confirmation and username rules', () => {
  const validSignup = signupSchema.safeParse({
    fullName: 'Alex Mercer',
    username: 'alex_mercer',
    gamerTag: 'VortexX',
    email: 'alex@example.com',
    password: 'Password123!',
    confirmPassword: 'Password123!',
  });
  assert.equal(validSignup.success, true);

  const mismatch = signupSchema.safeParse({
    fullName: 'Alex Mercer',
    username: 'alex_mercer',
    gamerTag: 'VortexX',
    email: 'alex@example.com',
    password: 'Password123!',
    confirmPassword: 'DifferentPassword',
  });
  assert.equal(mismatch.success, false);

  const badLogin = loginSchema.safeParse({ email: 'not-an-email', password: '123' });
  assert.equal(badLogin.success, false);

  assert.equal(forgotPasswordSchema.safeParse({ email: 'a@b.com' }).success, true);
  assert.equal(
    resetPasswordSchema.safeParse({
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    }).success,
    true
  );
});

test('Profile, Team, Registration, Contact, and Admin validators enforce domain rules', () => {
  assert.equal(
    profileUpdateSchema.safeParse({
      username: 'player_one',
      gamer_tag: 'PlayerOne',
      bio: 'Competitive IGL',
      favorite_games: ['Valorant'],
    }).success,
    true
  );

  assert.equal(
    privacySettingsSchema.safeParse({
      show_stats: true,
      show_history: false,
      allow_team_invites: true,
    }).success,
    true
  );

  assert.equal(
    playerGameIdSchema.safeParse({
      game_id: '00000000-0000-4000-8000-000000000001',
      in_game_name: 'Vortex#NA1',
      in_game_id: '55192038',
      region: 'NA',
    }).success,
    true
  );

  assert.equal(
    createTeamSchema.safeParse({
      name: 'Apex Vanguard',
      tag: 'APXV',
      description: '5v5 squad',
    }).success,
    true
  );

  assert.equal(
    createTeamSchema.safeParse({
      name: 'Apex Vanguard',
      tag: 'X',
    }).success,
    false
  );

  assert.equal(
    invitePlayerSchema.safeParse({
      identifier: 'vortex_x',
      proposed_role: 'co_captain',
    }).success,
    true
  );

  assert.equal(
    registrationCreateSchema.safeParse({
      tournamentId: '00000000-0000-4000-8000-000000000002',
      teamId: null,
    }).success,
    true
  );

  assert.equal(
    contactMessageSchema.safeParse({
      name: 'Sam',
      email: 'sam@example.com',
      subject: 'Match dispute',
      message: 'Please review round 2 match score screenshot.',
    }).success,
    true
  );

  assert.equal(
    adminGameSchema.safeParse({
      name: 'Valorant',
      short_code: 'VAL',
      genre: 'Tactical 5v5',
      description: 'Tactical 5v5 competitive shooter.',
      default_team_size: 5,
      supported_formats: ['single_elimination'],
      is_active: true,
    }).success,
    true
  );

  assert.equal(
    adminTournamentSchema.safeParse({
      title: 'Invalid Date Order Event',
      game_id: '00000000-0000-4000-8000-000000000003',
      description: 'Detailed tournament description text here.',
      rules: 'Complete ruleset content goes right here.',
      format: 'single_elimination',
      registration_type: 'team',
      team_size: 5,
      prize_pool: '$1,000',
      registration_deadline: '2026-12-10T12:00:00Z',
      starts_at: '2026-12-08T12:00:00Z',
      ends_at: '2026-12-12T12:00:00Z',
      max_slots: 16,
      status: 'draft',
    }).success,
    false
  );

  assert.equal(
    createTeamSchema.safeParse({
      name: 'Apex MultiTitle',
      tag: 'APXM',
      primary_game_id: '',
    }).success,
    true
  );

  assert.equal(
    adminMatchResultSchema.safeParse({
      score_a: 2,
      score_b: 1,
      winner_reg_id: '00000000-0000-4000-8000-000000000004',
      status: 'completed',
    }).success,
    true
  );

  assert.equal(
    adminMatchResultSchema.safeParse({
      score_a: 2,
      score_b: 1,
      winner_reg_id: '',
      status: 'completed',
    }).success,
    false
  );

  assert.equal(
    adminUserUpdateSchema.safeParse({
      role: 'moderator',
      account_status: 'suspended',
    }).success,
    true
  );
});

test('Utils slugify, isSafeUrl, and rate limiter work safely', () => {
  assert.equal(slugify('E-SPORT X Valorant Open!'), 'e-sport-x-valorant-open');
  assert.equal(isSafeUrl('/tournaments/open'), true);
  assert.equal(isSafeUrl('https://esportx.gg/logo.png'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('//evil.example/redirect'), false);

  const key = `test-rl-${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, false);

  const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const prevProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const prevVercelEnv = process.env.VERCEL_ENV;
  try {
    process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'esportsx-six.vercel.app';
    process.env.VERCEL_ENV = 'production';
    assert.equal(getSiteUrl(), 'https://esportsx-six.vercel.app');
  } finally {
    if (prevSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl;
    if (prevProdUrl === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    else process.env.VERCEL_PROJECT_PRODUCTION_URL = prevProdUrl;
    if (prevVercelEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = prevVercelEnv;
  }

  const fakeReq = (origin: string, host: string, forwardedHost?: string) =>
    ({
      headers: {
        get(name: string) {
          if (name === 'origin') return origin;
          if (name === 'host') return host;
          if (name === 'x-forwarded-host') return forwardedHost ?? null;
          return null;
        },
      },
    }) as never;

  assert.equal(
    verifySameOrigin(fakeReq('https://esportsx-six.vercel.app', 'internal.vercel', 'esportsx-six.vercel.app')),
    true
  );
  assert.equal(
    verifySameOrigin(fakeReq('https://evil.example', 'esportsx-six.vercel.app')),
    false
  );
});

test('Security & Integrity Static Audit across codebase', () => {
  // 1. Ensure SQL migration locks handle_new_user to 'player' and blocks email exposure
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/001_initial_schema.sql'),
    'utf8'
  );
  assert.match(sql, /'player',\s*'active'/);
  assert.match(sql, /revoke all on public\.profiles from anon, authenticated/i);
  assert.match(sql, /register_for_tournament/);
  assert.match(sql, /for update/i);
  assert.match(sql, /transfer_team_ownership/);
  assert.match(sql, /delete_team_safely/);
  assert.match(sql, /record_match_result/);

  // 2. Ensure seed.sql marks demo records with is_demo = true and has cleanup query
  const seed = fs.readFileSync(path.join(ROOT, 'supabase/seed.sql'), 'utf8');
  assert.match(seed, /is_demo/i);
  assert.match(seed, /delete from public\.tournaments where is_demo = true/i);

  // 3. Ensure no client component imports service role key or uses dangerouslySetInnerHTML
  const walk = (dir: string): string[] => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    return entries.flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (['node_modules', '.next'].includes(entry.name)) return [];
        return walk(full);
      }
      return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
    });
  };

  const files = [
    ...walk(path.join(ROOT, 'app')),
    ...walk(path.join(ROOT, 'components')),
    ...walk(path.join(ROOT, 'lib')),
    ...walk(path.join(ROOT, 'hooks')),
  ];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      content.includes('dangerouslySetInnerHTML'),
      false,
      `Found forbidden dangerouslySetInnerHTML in ${file}`
    );
    if (content.startsWith("'use client'") || content.startsWith('"use client"')) {
      assert.equal(
        content.includes('SUPABASE_SERVICE_ROLE_KEY'),
        false,
        `Client file ${file} references SUPABASE_SERVICE_ROLE_KEY`
      );
    }
  }

  // 4. Ensure email helper refuses to fake email delivery when unconfigured
  const emailTs = fs.readFileSync(path.join(ROOT, 'lib/email.ts'), 'utf8');
  assert.match(emailTs, /sent: false/);
});
