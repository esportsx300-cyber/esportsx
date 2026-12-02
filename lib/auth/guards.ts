import 'server-only';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { Profile, UserRole } from '@/types/database';

export interface AuthContext {
  userId: string;
  email: string;
  profile: Profile;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  // Read full own profile safely; use admin client if available to include email or fallback to user.email
  const admin = createAdminSupabaseClient();
  const reader = admin ?? supabase;

  const { data: profile } = await reader
    .from('profiles')
    .select(
      admin
        ? '*'
        : 'id, username, full_name, gamer_tag, avatar_url, bio, favorite_games, role, account_status, privacy_settings, created_at, updated_at'
    )
    .eq('id', user.id)
    .maybeSingle();

  if (!profile) return null;

  const hydratedProfile = {
    ...(profile as unknown as Profile),
    email: (profile as { email?: string }).email ?? user.email ?? '',
  };

  return {
    userId: user.id,
    email: user.email ?? hydratedProfile.email,
    profile: hydratedProfile,
  };
}

export async function requireUser(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect('/auth/login');
  }
  if (ctx.profile.account_status !== 'active') {
    redirect('/auth/login?error=account_restricted');
  }
  return ctx;
}

export async function requireStaff(
  allowedRoles: UserRole[] = ['admin', 'organizer', 'moderator']
): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect('/');
  }
  if (
    ctx.profile.account_status !== 'active' ||
    !allowedRoles.includes(ctx.profile.role)
  ) {
    redirect('/');
  }
  return ctx;
}

export async function requireAdmin(): Promise<AuthContext> {
  return requireStaff(['admin']);
}

export async function requireApiUser(): Promise<
  { ok: true; ctx: AuthContext } | { ok: false; status: number; error: string }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }
  if (ctx.profile.account_status !== 'active') {
    return {
      ok: false,
      status: 403,
      error: `Account is currently ${ctx.profile.account_status}.`,
    };
  }
  return { ok: true, ctx };
}

export async function requireApiStaff(
  allowedRoles: UserRole[] = ['admin', 'organizer', 'moderator']
): Promise<
  { ok: true; ctx: AuthContext } | { ok: false; status: number; error: string }
> {
  const auth = await requireApiUser();
  if (!auth.ok) return auth;

  if (!allowedRoles.includes(auth.ctx.profile.role)) {
    return {
      ok: false,
      status: 403,
      error: 'Insufficient administrative permissions.',
    };
  }
  return auth;
}
