import type { SupabaseClient } from "@supabase/supabase-js";

export interface SkincareNote {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export async function getNotes(supabase: SupabaseClient, userId: string): Promise<SkincareNote[]> {
  const { data, error } = await supabase
    .from("skincare_notes")
    .select("id, content, created_at, updated_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data as SkincareNote[];
}

export async function addNote(supabase: SupabaseClient, userId: string, content: string): Promise<SkincareNote> {
  const { data, error } = await supabase
    .from("skincare_notes")
    .insert({ user_id: userId, content })
    .select("id, content, created_at, updated_at")
    .single();
  if (error) throw error;
  return data as SkincareNote;
}

export async function updateNote(supabase: SupabaseClient, id: string, content: string): Promise<void> {
  const { error } = await supabase
    .from("skincare_notes")
    .update({ content })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteNote(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase
    .from("skincare_notes")
    .delete()
    .eq("id", id);
  if (error) throw error;
}
