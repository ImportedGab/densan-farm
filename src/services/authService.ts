import type { Profile, StaffSession } from "../types/database";
import {
  createMockSession,
  getMockSession,
  saveMockSession,
} from "./mockData";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

export const isDemoAuthMode = !isSupabaseConfigured;

type AuthListener = (session: StaffSession | null) => void;
const mockListeners = new Set<AuthListener>();

function notifyMockListeners(session: StaffSession | null): void {
  mockListeners.forEach((cb) => cb(session));
}

async function fetchActiveProfile(userId: string): Promise<Profile> {
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to verify staff profile: ${error.message}`);
  }
  if (!data || !data.is_active) {
    await supabase.auth.signOut();
    throw new Error("This account does not have active staff access.");
  }

  return data as Profile;
}

export async function signInWithPassword(
  email: string,
  password: string
): Promise<StaffSession> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error("Email and password are required.");
  }

  if (!isSupabaseConfigured || !supabase) {
    const mockSession = createMockSession(cleanEmail);
    saveMockSession(mockSession);
    notifyMockListeners(mockSession);
    return mockSession;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message ?? "Invalid email or password.");
  }

  const profile = await fetchActiveProfile(data.user.id);
  return {
    user: {
      id: data.user.id,
      email: data.user.email ?? cleanEmail,
    },
    profile,
  };
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    saveMockSession(null);
    notifyMockListeners(null);
    return;
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(`Sign out failed: ${error.message}`);
  }
}

export async function getCurrentStaffSession(): Promise<StaffSession | null> {
  if (!isSupabaseConfigured || !supabase) {
    return getMockSession();
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  try {
    const profile = await fetchActiveProfile(data.user.id);
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? "",
      },
      profile,
    };
  } catch {
    return null;
  }
}

export function onAuthStateChange(callback: AuthListener): () => void {
  if (!isSupabaseConfigured || !supabase) {
    mockListeners.add(callback);
    return () => {
      mockListeners.delete(callback);
    };
  }

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session?.user) {
      callback(null);
      return;
    }

    void fetchActiveProfile(session.user.id)
      .then((profile) => {
        callback({
          user: {
            id: session.user.id,
            email: session.user.email ?? "",
          },
          profile,
        });
      })
      .catch(() => callback(null));
  });

  return () => {
    data.subscription.unsubscribe();
  };
}
