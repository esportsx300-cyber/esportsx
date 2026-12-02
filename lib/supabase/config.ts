export function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!isValidHttpUrl(url) || !anonKey || anonKey === 'your_supabase_anon_key') {
    return null;
  }
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export function getServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || key === 'your_supabase_service_role_key') return null;
  return key;
}

export function isGoogleAuthEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === 'true';
}

function isLocalHostname(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

export function getSiteUrl(): string {
  const explicitUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const deploymentHost = process.env.VERCEL_URL;
  const isVercel = Boolean(process.env.VERCEL || prodHost || deploymentHost);

  if (isValidHttpUrl(explicitUrl) && !(isVercel && isLocalHostname(explicitUrl))) {
    return explicitUrl.replace(/\/$/, '');
  }

  const vercelHost =
    process.env.VERCEL_ENV === 'preview'
      ? deploymentHost || prodHost
      : prodHost || deploymentHost;

  if (vercelHost) {
    const normalized = vercelHost.startsWith('http') ? vercelHost : `https://${vercelHost}`;
    if (isValidHttpUrl(normalized)) return normalized.replace(/\/$/, '');
  }

  if (isValidHttpUrl(explicitUrl)) {
    return explicitUrl.replace(/\/$/, '');
  }

  return 'http://localhost:3000';
}
