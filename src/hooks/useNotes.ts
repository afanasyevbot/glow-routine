"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getNotes, addNote, updateNote, deleteNote, type SkincareNote } from "@/lib/db/notes";

export function useNotes(userId: string | null) {
  const [notes, setNotes] = useState<SkincareNote[]>([]);
  const [loading, setLoading] = useState(true);
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const fetchNotes = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getNotes(supabase, userId);
      setNotes(data);
    } catch (err) {
      console.error("[useNotes] fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  async function add(content: string) {
    if (!userId) return;
    const note = await addNote(supabase, userId, content);
    setNotes((prev) => [note, ...prev]);
  }

  async function update(id: string, content: string) {
    await updateNote(supabase, id, content);
    setNotes((prev) => prev.map((n) => n.id === id ? { ...n, content, updated_at: new Date().toISOString() } : n));
  }

  async function remove(id: string) {
    await deleteNote(supabase, id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  return { notes, loading, add, update, remove, refetch: fetchNotes };
}
