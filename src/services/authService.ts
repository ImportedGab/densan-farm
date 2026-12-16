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

function friendlyAuthError(raw?: string): string {
  const msg = (raw ?? "").toLowerCase();
  if (
    msg.includes("invalid login credentials") ||
    msg.includes("invalid_credentials") ||
    msg.includes("invalid email or password")
  ) {
    return "Incorrect email or password. Please double-check and try again.";
  }
  if (msg.includes("email not confirmed")) {
    return "This owner account isn't confirmed yet. Enable 'Auto Confirm User' in Supabase Auth.";
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Too many sign-in attempts. Please wait a minute and try again.";
  }
  if (
    msg.includes("invalid path") ||
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("load failed")
  ) {
    return "Could not connect to the farm server. Please check your internet connection or Supabase Project URL.";
  }
  return "Unable to sign in right now. Please check your email and password and try again.";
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
    throw new Error("Could not verify your staff access right now. Please try again.");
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
    throw new Error(friendlyAuthError(error?.message));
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
