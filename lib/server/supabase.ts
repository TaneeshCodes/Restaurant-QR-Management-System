import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const globalForSupabase = globalThis as unknown as {
  __qrSupabaseAdmin?: SupabaseClient | null;
};

function resolveSupabaseConfig(): { url: string; key: string } | null {
  const url =
    process.env.SUPABASE_URL ??
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    '';

  if (!url.trim() || !key.trim()) {
    return null;
  }

  return { url: url.trim(), key: key.trim() };
}

export function isSupabaseEnabled(): boolean {
  return resolveSupabaseConfig() !== null;
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (globalForSupabase.__qrSupabaseAdmin !== undefined) {
    return globalForSupabase.__qrSupabaseAdmin;
  }

  const config = resolveSupabaseConfig();
  if (!config) {
    globalForSupabase.__qrSupabaseAdmin = null;
    return null;
  }

  globalForSupabase.__qrSupabaseAdmin = createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return globalForSupabase.__qrSupabaseAdmin;
}
