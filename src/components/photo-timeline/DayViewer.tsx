"use client";
import { useEffect, useState } from "react";
import type { JournalEntry } from "@/lib/db/journal";
import { formatDateMedium } from "@/lib/date";
import { DayPhotoThumb } from "./DayPhotoThumb";
import { FullscreenViewer } from "./FullscreenViewer";

/** Full-screen day sheet: photo grid + skin journal note */
export function DayViewer({
  date,
  headerLabel,
  entries,
  onClose,
  onDelete,
  onUpdateNote,
}: {
  date: string;
  headerLabel?: string;
  entries: JournalEntry[];
  onClose: () => void;
  onDelete: (entryId: string, photoPath: string) => void;
  onUpdateNote: (entryId: string, note: string) => Promise<void>;
}) {
  const [viewingPhotoIndex, setViewingPhotoIndex] = useState<number | null>(null);
  const firstEntry = entries[0];
  const [note, setNote] = useState(firstEntry?.note ?? "");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);

  const headerDate = headerLabel ?? formatDateMedium(date);

  function handleDelete(entryId: string, photoPath: string) {
    if (viewingPhotoIndex !== null) {
      const deletedIdx = entries.findIndex((e) => e.id === entryId);
      if (deletedIdx !== -1 && deletedIdx <= viewingPhotoIndex) {
        setViewingPhotoIndex(prev => prev !== null ? Math.max(0, prev - 1) : null);
      }
      if (entries.length <= 1) {
        setViewingPhotoIndex(null);
        onClose();
      }
    }
    onDelete(entryId, photoPath);
  }

  async function handleSaveNote() {
    if (!firstEntry) return;
    setSavingNote(true);
    try {
      await onUpdateNote(firstEntry.id, note);
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 2000);
    } finally {
      setSavingNote(false);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && viewingPhotoIndex === null) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, viewingPhotoIndex]);

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col bg-[#0f0f0f]">
        <div className="shrink-0 flex items-center justify-between px-4 pt-[env(safe-area-inset-top,16px)] pb-3 border-b border-white/10">
          <button onClick={onClose} className="text-white/70 text-sm font-medium py-2 pr-4 touch-manipulation">
            ✕ Close
          </button>
          <div className="text-white font-semibold text-[15px]">{headerDate}</div>
          <div className="w-16" />
        </div>

        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-[env(safe-area-inset-bottom,24px)]">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-white/40 mb-2">
            {entries.length} {entries.length === 1 ? "Photo" : "Photos"}
          </div>
          <div className="grid grid-cols-2 gap-2 mb-6">
            {entries.map((entry, i) => (
              <DayPhotoThumb
                key={entry.id}
                entry={entry}
                onClick={() => setViewingPhotoIndex(i)}
              />
            ))}
          </div>

          <div className="text-[11px] font-semibold uppercase tracking-wide text-white/40 mb-2">
            Skin Journal
          </div>
          <div className="rounded-xl bg-white/10 p-3 mb-3">
            <textarea
              className="w-full bg-transparent text-[14px] text-white placeholder:text-white/30 resize-none outline-none leading-relaxed"
              rows={4}
              maxLength={1000}
              placeholder="How's your skin today? Redness, dryness, breakouts…"
              value={note}
              onChange={(e) => { setNote(e.target.value); setNoteSaved(false); }}
            />
            <div className="flex justify-between items-center mt-1">
              <span className="text-[11px] text-white/30">{note.length}/1000</span>
              <button
                onClick={handleSaveNote}
                disabled={savingNote}
                className="rounded-full bg-glow-primary px-4 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50 active:opacity-70 touch-manipulation"
              >
                {noteSaved ? "Saved ✓" : savingNote ? "Saving…" : "Save note"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewingPhotoIndex !== null && (
        <FullscreenViewer
          entries={entries}
          initialIndex={viewingPhotoIndex}
          onClose={() => setViewingPhotoIndex(null)}
          onDelete={handleDelete}
        />
      )}
    </>
  );
}
