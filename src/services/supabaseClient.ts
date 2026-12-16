import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type EnvMap = Record<string, string | undefined>;
const metaEnv = (import.meta as { env?: EnvMap }).env ?? {};

const rawSupabaseUrl = metaEnv.VITE_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

function normalizeSupabaseUrl(raw: string): string {
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    // Strip accidental paths like /rest/v1 or trailing slashes on *.supabase.co URLs
    if (parsed.hostname.endsWith(".supabase.co")) {
      return parsed.origin;
    }
    return raw.replace(/\/+$/, "");
  } catch {
    return raw;
  }
}

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
