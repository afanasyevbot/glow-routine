"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getProfile, updateProfile, type Profile } from "@/lib/db/profiles";

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const fetchProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    setUserId(data.user.id);
    setLoading(true);
    const p = await getProfile(supabase, data.user.id);
    setProfile(p);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  async function update(updates: Partial<Omit<Profile, "id" | "tier">>) {
    if (!userId) return;
    const updated = await updateProfile(supabase, userId, updates);
    setProfile(updated);
  }

  return { profile, userId, update, loading, refetch: fetchProfile };
}
