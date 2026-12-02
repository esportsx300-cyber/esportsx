import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv } from '@/lib/supabase/config';

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const env = getSupabaseEnv();
  if (!env) {
    // When Supabase env is unconfigured, still protect private shells from unauthorized access
    const path = request.nextUrl.pathname;
    if (path.startsWith('/dashboard')) {
      return NextResponse.redirect(new URL('/auth/login', request.url));
    }
    if (path.startsWith('/admin')) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return response;
  }

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Forward Supabase auth query redirects that land on "/" when /auth/callback isn't allowlisted yet
  if (pathname === '/') {
    const sp = request.nextUrl.searchParams;
    if (sp.has('code') || (sp.has('token_hash') && sp.has('type'))) {
      const cbUrl = new URL('/auth/callback', request.url);
      cbUrl.search = request.nextUrl.search;
      return NextResponse.redirect(cbUrl);
    }
    const authErrCode = sp.get('error_code') || sp.get('error');
    if (authErrCode) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('error', authErrCode);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname.startsWith('/dashboard')) {
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname.startsWith('/admin')) {
    if (!user) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, account_status')
      .eq('id', user.id)
      .maybeSingle();

    const allowedStaff =
      profile &&
      profile.account_status === 'active' &&
      ['admin', 'organizer', 'moderator'].includes(profile.role);

    if (!allowedStaff) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  if ((pathname === '/auth/login' || pathname === '/auth/signup') && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
