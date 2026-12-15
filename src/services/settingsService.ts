import type { FarmSettings, FarmSettingsInput } from "../types/database";
import { getCurrentStaffSession } from "./authService";
import { getMockSettings, saveMockSettings } from "./mockData";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

export async function getFarmSettings(): Promise<FarmSettings> {
  if (!isSupabaseConfigured || !supabase) {
    return getMockSettings();
  }

  const { data, error } = await supabase
    .from("farm_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load farm settings: ${error.message}`);
  }

  return (data as FarmSettings | null) ?? getMockSettings();
}

export async function updateFarmSettings(
  input: FarmSettingsInput
): Promise<FarmSettings> {
  const session = await getCurrentStaffSession();
  const staffId = session?.user.id ?? null;

  const payload = {
    phone: input.phone.trim(),
    viber: input.viber.trim(),
    messenger_url: input.messenger_url.trim(),
    email: input.email.trim(),
    pickup_hours: input.pickup_hours.trim(),
    delivery_areas: input.delivery_areas.trim(),
    google_maps_url: input.google_maps_url.trim(),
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
