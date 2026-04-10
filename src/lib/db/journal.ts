import type { SupabaseClient } from "@supabase/supabase-js";

export interface JournalEntry {
  id: string;
  user_id: string;
  photo_path: string;
  date: string;
  tags: string[];
  note: string;
  created_at: string;
  signedUrl?: string; // Populated on demand, not stored in DB
}

export async function getJournalEntries(
  supabase: SupabaseClient,
  userId: string,
  limit = 30,
  offset = 0
): Promise<JournalEntry[]> {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  // Generate signed URLs for each photo
  const entries = data as JournalEntry[];
  const withUrls = await Promise.all(
    entries.map(async (entry) => {
      const { data: urlData } = await supabase.storage
        .from("selfies")
        .createSignedUrl(entry.photo_path, 3600); // 1 hour expiry
      return { ...entry, signedUrl: urlData?.signedUrl };
    })
  );

  return withUrls;
}

export async function createJournalEntry(
  supabase: SupabaseClient,
  userId: string,
  photoPath: string,
  date: string,
  note = "",
  tags: string[] = []
): Promise<JournalEntry> {
  const { data, error } = await supabase
    .from("journal_entries")
    .insert({ user_id: userId, photo_path: photoPath, date, note, tags })
    .select()
    .single();

  if (error) throw error;
  return data as JournalEntry;
}

export async function deleteJournalEntry(
  supabase: SupabaseClient,
  entryId: string,
  photoPath: string
) {
  // Delete photo from storage first
  const { error: storageError } = await supabase.storage
    .from("selfies")
    .remove([photoPath]);
  if (storageError) console.error("[journal] storage delete error:", storageError);

  // Then delete DB record
  const { error } = await supabase
    .from("journal_entries")
    .delete()
    .eq("id", entryId);

  if (error) throw error;
}
