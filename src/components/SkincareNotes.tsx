"use client";
import { useState } from "react";
import type { SkincareNote } from "@/lib/db/notes";

interface Props {
  notes: SkincareNote[];
  loading: boolean;
  onAdd: (content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function formatTs(ts: string) {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}

export function SkincareNotes({ notes, loading, onAdd, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleAdd() {
    const text = draft.trim();
    if (!text) return;
    setSaving(true);
    try {
      await onAdd(text);
      setDraft("");
      setOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mb-3">
      {/* Section label */}
      <div className="flex items-center gap-2 mb-2 mx-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-glow-muted">Skincare Notes</span>
        <div className="flex-1 h-px bg-glow-border" />
      </div>

      {/* New note input */}
      {open ? (
        <div className="rounded-card border border-glow-border bg-white p-3 mb-2">
          <textarea
            className="w-full text-[13px] text-glow-text bg-transparent resize-none outline-none placeholder:text-glow-muted"
            rows={4}
            maxLength={2000}
            placeholder="Write a skincare note…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoFocus
          />
          <div className="flex justify-between items-center mt-2 gap-2">
            <button
              onClick={() => { setOpen(false); setDraft(""); }}
              className="flex-1 rounded-full border border-glow-border py-2.5 text-[13px] font-semibold text-glow-muted active:opacity-60 touch-manipulation"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={!draft.trim() || saving}
              className="flex-1 rounded-full bg-glow-primary py-2.5 text-[13px] font-semibold text-white disabled:opacity-40 active:opacity-70 touch-manipulation"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="w-full rounded-card border border-dashed border-glow-primary bg-white py-3 text-[13px] font-semibold text-glow-primary active:opacity-60 touch-manipulation mb-2"
        >
          + Add note
        </button>
      )}

      {/* Notes list */}
      {loading ? (
        <div className="rounded-card border border-glow-border bg-white p-4 text-center text-[12px] text-glow-muted">
          Loading notes…
        </div>
      ) : (
        notes.map((note) => (
          <div
            key={note.id}
            className="rounded-card border border-glow-border bg-white p-3 mb-2"
          >
            <p className="text-[13px] text-glow-text leading-relaxed whitespace-pre-wrap">{note.content}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] text-glow-muted">{formatTs(note.created_at)}</span>
              <button
                onClick={() => handleDelete(note.id)}
                disabled={deletingId === note.id}
                className="py-1 px-2 text-[11px] text-red-400 active:opacity-60 touch-manipulation disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
