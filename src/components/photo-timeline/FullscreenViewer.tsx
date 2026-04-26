"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { JournalEntry } from "@/lib/db/journal";
import { useSignedUrl } from "./url-cache";

/** Full-screen single-photo viewer with swipe navigation (scoped to a day's entries) */
export function FullscreenViewer({
  entries,
  initialIndex,
  onClose,
  onDelete,
}: {
  entries: JournalEntry[];
  initialIndex: number;
  onClose: () => void;
  onDelete: (entryId: string, photoPath: string) => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const entry = entries[index];
  const url = useSignedUrl(entry?.photo_path ?? "", true);

  useEffect(() => { setConfirmDelete(false); }, [index]);
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  useSignedUrl(entries[index - 1]?.photo_path ?? "", index > 0);
  useSignedUrl(entries[index + 1]?.photo_path ?? "", index < entries.length - 1);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0 && index < entries.length - 1) setIndex(i => i + 1);
    if (dx > 0 && index > 0) setIndex(i => i - 1);
  }, [index, entries.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setIndex(i => Math.max(0, i - 1));
      if (e.key === "ArrowRight") setIndex(i => Math.min(entries.length - 1, i + 1));
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entries.length, onClose]);

  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top,16px)] pb-3">
        <button onClick={onClose} className="text-white text-sm font-medium px-2 py-1 touch-manipulation">
          ‹ Back
        </button>
        <div className="text-white/60 text-xs">
          {index + 1} / {entries.length}
        </div>
        {confirmDelete ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigator.vibrate?.(30);
              onDelete(entry.id, entry.photo_path);
              if (entries.length === 1) { onClose(); return; }
              setIndex(i => Math.max(0, i - 1));
              setConfirmDelete(false);
            }}
            className="text-red-400 text-sm font-semibold px-2 py-1 touch-manipulation"
          >
            Confirm?
          </button>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); setConfirmDelete(true); }}
            className="text-red-400 text-sm font-medium px-2 py-1 touch-manipulation"
          >
            Delete
          </button>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center p-4 relative">
        {index > 0 && (
          <button
            onClick={() => setIndex(i => i - 1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white text-lg touch-manipulation"
          >‹</button>
        )}
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={`Photo ${index + 1}`}
            className="max-h-full max-w-full rounded-xl object-contain select-none pointer-events-none"
            draggable={false}
          />
        ) : (
          <div className="text-white/40 text-sm">Loading…</div>
        )}
        {index < entries.length - 1 && (
          <button
            onClick={() => setIndex(i => i + 1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white text-lg touch-manipulation"
          >›</button>
        )}
      </div>

      {entries.length > 1 && (
        <div className="flex justify-center gap-1.5 pb-4">
          {entries.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all touch-manipulation ${i === index ? "bg-white w-3" : "bg-white/40 w-1.5"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
