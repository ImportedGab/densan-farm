import type { FarmSettings, FarmSettingsInput } from "../types/database";
import { getCurrentStaffSession } from "./authService";
import { getMockSettings, saveMockSettings } from "./mockData";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

export async function getFarmSettings(): Promise<FarmSettings> {
  if (!isSupabaseConfigured || !supabase) {
    const mock = getMockSettings();
    return {
      ...mock,
      reservation_expiry_hours: mock.reservation_expiry_hours ?? 48,
    };
  }

  const { data, error } = await supabase
    .from("farm_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load farm settings: ${error.message}`);
  }

  if (!data) return getMockSettings();
  const row = data as Partial<FarmSettings>;
  return {
    ...getMockSettings(),
    ...row,
    reservation_expiry_hours:
      typeof row.reservation_expiry_hours === "number"
        ? row.reservation_expiry_hours
        : 48,
  };
}

export async function updateFarmSettings(
  input: FarmSettingsInput
): Promise<FarmSettings> {
  const session = await getCurrentStaffSession();
  const staffId = session?.user.id ?? null;

  const cleanExpiry = Math.max(
    0,
    Math.min(720, Math.round(Number(input.reservation_expiry_hours) || 0))
  );

  const payload = {
    phone: input.phone.trim(),
    viber: input.viber.trim(),
    messenger_url: input.messenger_url.trim(),
    email: input.email.trim(),
    pickup_hours: input.pickup_hours.trim(),
    delivery_areas: input.delivery_areas.trim(),
    google_maps_url: input.google_maps_url.trim(),
    reservation_expiry_hours: cleanExpiry,
    updated_by: staffId,
  };

  if (!isSupabaseConfigured || !supabase) {
    const updated: FarmSettings = {
      id: 1,
      ...payload,
      updated_at: new Date().toISOString(),
    };
    saveMockSettings(updated);
    return updated;
  }

  const { data, error } = await supabase
    .from("farm_settings")
    .update(payload)
    .eq("id", 1)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update farm settings.");
  }
  return data as FarmSettings;
}
