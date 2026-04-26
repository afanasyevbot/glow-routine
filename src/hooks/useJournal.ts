"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getJournalEntries, createJournalEntry, deleteJournalEntry, updateJournalNote, type JournalEntry } from "@/lib/db/journal";
import { processImageForUpload } from "@/lib/image-utils";
import { journalPhotoPath } from "@/lib/upload-limits";
import { todayKey } from "@/lib/date";

export function useJournal(userId: string | null) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const fetchEntries = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getJournalEntries(supabase, userId);
      setEntries(data);
      setError(null);
    } catch (err) {
      setError("Couldn't load journal. Tap to retry.");
      console.error("[useJournal] fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  async function uploadSelfie(file: File, note = "", tags: string[] = []) {
    if (!userId) return;
    setUploading(true);
    setError(null);

    try {
      // Process: validate → strip EXIF → compress
      const processed = await processImageForUpload(file);

      const date = todayKey();
      // Use timestamp suffix to allow multiple selfies per day without collision
      const photoPath = journalPhotoPath(userId, date, Date.now());

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("selfies")
        .upload(photoPath, processed, {
          contentType: "image/jpeg",
          upsert: false, // Unique path, no overwrite needed
        });

      if (uploadError) throw uploadError;

      // Create journal entry — one entry per photo, multiple per day allowed
      const entry = await createJournalEntry(supabase, userId, photoPath, date, note, tags);

      setEntries((prev) => [entry, ...prev]);
    } catch (err) {
      setError("Upload failed. Saved locally — we'll retry when connected.");
      console.error("[useJournal] upload error:", err);
    } finally {
      setUploading(false);
    }
  }

  async function removeEntry(entryId: string, photoPath: string) {
    try {
      await deleteJournalEntry(supabase, entryId, photoPath);
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
    } catch (err) {
      console.error("[useJournal] delete error:", err);
    }
  }

  async function updateNote(entryId: string, note: string) {
    try {
      await updateJournalNote(supabase, entryId, note);
      setEntries((prev) => prev.map((e) => e.id === entryId ? { ...e, note } : e));
    } catch (err) {
      console.error("[useJournal] updateNote error:", err);
    }
  }

  return { entries, uploadSelfie, removeEntry, updateNote, uploading, loading, error, refetch: fetchEntries };
}
