import type { SupabaseClient } from "@supabase/supabase-js";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  skin_type: string | null;
  skin_concerns: string[];
  tier: string;
  timezone: string;
  onboarding_complete: boolean;
  reminder_am_enabled: boolean;
  reminder_am_time: string;
  reminder_pm_enabled: boolean;
  reminder_pm_time: string;
}

export async function getProfile(supabase: SupabaseClient, userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) { console.error("[profiles] fetch error:", error); return null; }
  return data as Profile;
}

export async function updateProfile(
  supabase: SupabaseClient,
  userId: string,
  updates: Partial<Omit<Profile, "id" | "tier">>
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", userId)
    .select()
    .single();

  if (error) throw error;
  return data as Profile;
}
