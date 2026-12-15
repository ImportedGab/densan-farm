import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type EnvMap = Record<string, string | undefined>;
const metaEnv = (import.meta as { env?: EnvMap }).env ?? {};

const supabaseUrl = metaEnv.VITE_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
