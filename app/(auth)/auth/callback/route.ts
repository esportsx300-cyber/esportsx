import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';

function resolveRedirectOrigin(request: NextRequest, fallbackOrigin: string): string {
  if (process.env.NODE_ENV === 'development') return fallbackOrigin;
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const hostHeader = request.headers.get('host')?.split(',')[0]?.trim();
  const trustedProxyHost =
    forwardedHost &&
    /^[a-z0-9.-]+(:\d+)?$/i.test(forwardedHost) &&
    (process.env.VERCEL === '1' || forwardedHost === hostHeader);

  if (trustedProxyHost) {
    const protoHeader = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const proto = protoHeader === 'http' ? 'http' : 'https';
    return `${proto}://${forwardedHost}`;
  }
  return fallbackOrigin;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const redirectOrigin = resolveRedirectOrigin(request, origin);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const errorCode = searchParams.get('error_code');
  const errorParam = searchParams.get('error');
  const next = searchParams.get('next');
  const safeNext =
    next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';

  if (errorCode || errorParam) {
    const loginUrl = new URL('/auth/login', redirectOrigin);
    loginUrl.searchParams.set('error', errorCode || errorParam || 'auth_callback_failed');
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${redirectOrigin}${safeNext}`);
      }
    }

    if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error) {
        return NextResponse.redirect(`${redirectOrigin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(
    `${redirectOrigin}/auth/login?error=auth_callback_failed`
  );
}
