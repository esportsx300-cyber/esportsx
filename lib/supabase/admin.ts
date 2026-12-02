import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getServiceRoleKey, getSupabaseEnv } from './config';

export function createAdminSupabaseClient(): SupabaseClient | null {
  const env = getSupabaseEnv();
  const serviceKey = getServiceRoleKey();
  if (!env || !serviceKey) return null;

  return createClient(env.url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
