"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSignedUrl, type JournalEntry } from "@/lib/db/journal";
import { formatDateMedium, formatDateShort } from "@/lib/date";

interface PhotoTimelineProps {
  entries: JournalEntry[];
  onDelete: (entryId: string, photoPath: string) => void;
}

/** Cache signed URLs in memory so we don't re-fetch on re-render */
const urlCache = new Map<string, string>();

function useSignedUrl(photoPath: string, shouldLoad: boolean) {
  const [url, setUrl] = useState<string | undefined>(() => urlCache.get(photoPath));

  useEffect(() => {
    // Reset immediately to cached value (or clear) whenever the path changes
    const cached = urlCache.get(photoPath);
    setUrl(cached);

    if (!shouldLoad || cached) return;

    let cancelled = false;
    const supabase = createClient();
    getSignedUrl(supabase, photoPath).then((signedUrl) => {
      if (cancelled || !signedUrl) return;
      urlCache.set(photoPath, signedUrl);
      setUrl(signedUrl);
    });
    return () => { cancelled = true; };
  }, [photoPath, shouldLoad]);

  return url;
}

function PhotoThumbnail({
  entry,
  onClick,
}: {
  entry: JournalEntry;
  onClick: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const url = useSignedUrl(entry.photo_path, visible);

  return (
    <button
      ref={ref}
      onClick={onClick}
      className="relative aspect-square overflow-hidden rounded-xl bg-[#f5f0f5] touch-manipulation"
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`Selfie from ${entry.date}`}
          className="h-full w-full object-cover pointer-events-none select-none"
          loading="lazy"
          draggable={false}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-2xl pointer-events-none">📸</div>
      )}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent px-1.5 pb-1 pt-4 pointer-events-none">
        <div className="text-[10px] text-white font-medium">
          {formatDateShort(entry.date)}
        </div>
      </div>
    </button>
  );
}

/** Full-screen viewer with swipe left/right to navigate */
function FullscreenViewer({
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
  const [showSwipeHint, setShowSwipeHint] = useState(() => {
    if (entries.length <= 1) return false;
    if (typeof sessionStorage === "undefined") return false;
    if (sessionStorage.getItem("_photoSwipeHinted")) return false;
    sessionStorage.setItem("_photoSwipeHinted", "1");
    return true;
  });
  const entry = entries[index];
  const url = useSignedUrl(entry?.photo_path ?? "", true);

  // Reset confirmDelete when index changes
  useEffect(() => {
    setConfirmDelete(false);
  }, [index]);

  // Auto-reset confirmDelete after 3 seconds
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  // Fade out swipe hint after 2 seconds
  useEffect(() => {
    if (!showSwipeHint) return;
    const t = setTimeout(() => setShowSwipeHint(false), 2000);
    return () => clearTimeout(t);
  }, [showSwipeHint]);

  // Prefetch adjacent
  useSignedUrl(entries[index - 1]?.photo_path ?? "", index > 0);
  useSignedUrl(entries[index + 1]?.photo_path ?? "", index < entries.length - 1);

  // Swipe handling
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

    // Only handle horizontal swipes (dx > dy in magnitude)
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;

    if (dx < 0 && index < entries.length - 1) setIndex(i => i + 1); // swipe left → next
    if (dx > 0 && index > 0) setIndex(i => i - 1);                  // swipe right → prev
  }, [index, entries.length]);

  const goTo = (i: number) => setIndex(Math.max(0, Math.min(entries.length - 1, i)));

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goTo(index - 1);
      if (e.key === "ArrowRight") goTo(index + 1);
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onClose]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top,16px)] pb-3">
        <button
          onClick={onClose}
          className="text-white text-sm font-medium px-2 py-1 touch-manipulation"
        >
          ✕ Close
        </button>
        <div className="text-white text-sm">
          {formatDateMedium(entry.date)}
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
            Confirm delete?
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setConfirmDelete(true);
            }}
            className="text-red-400 text-sm font-medium px-2 py-1 touch-manipulation"
          >
            Delete
          </button>
        )}
      </div>

      {/* Photo */}
      <div className="flex flex-1 items-center justify-center p-4 relative">
        {/* Prev arrow */}
        {index > 0 && (
          <button
            onClick={() => setIndex(i => i - 1)}
            aria-label="Previous photo"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white touch-manipulation"
          >
            ‹
          </button>
        )}

        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={`Selfie from ${entry.date}`}
            className="max-h-full max-w-full rounded-xl object-contain select-none pointer-events-none"
            draggable={false}
          />
        ) : (
          <div className="text-white/40 text-sm">Loading…</div>
        )}

        {/* Next arrow */}
        {index < entries.length - 1 && (
          <button
            onClick={() => setIndex(i => i + 1)}
            aria-label="Next photo"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white touch-manipulation"
          >
            ›
          </button>
        )}
      </div>

      {/* Dot indicators */}
      {entries.length > 1 && (
        <div className="flex justify-center gap-1.5 pb-3">
          {entries.map((e, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Go to photo ${i + 1} of ${entries.length}${e.date ? ` (${e.date})` : ""}`}
              aria-current={i === index ? "true" : undefined}
              className={`w-1.5 h-1.5 rounded-full transition-all touch-manipulation ${
                i === index ? "bg-white w-3" : "bg-white/40"
              }`}
            />
          ))}
        </div>
      )}

      {/* Note */}
      {entry.note && (
        <div className="px-4 pb-[env(safe-area-inset-bottom,16px)] text-center text-sm text-white/80">
          {entry.note}
        </div>
      )}

      {/* Swipe hint */}
      {showSwipeHint && (
        <div className="pb-[env(safe-area-inset-bottom,16px)] text-center text-xs text-white/60 animate-pulse">
          ← Swipe to navigate →
        </div>
      )}
    </div>
  );
}

export function PhotoTimeline({ entries, onDelete }: PhotoTimelineProps) {
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);

  if (entries.length === 0) return null;

  return (
    <>
      {/* Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {entries.map((entry, i) => (
          <PhotoThumbnail
            key={entry.id}
            entry={entry}
            onClick={() => setViewingIndex(i)}
          />
        ))}
      </div>

      {/* Full-screen viewer */}
      {viewingIndex !== null && (
        <FullscreenViewer
          entries={entries}
          initialIndex={viewingIndex}
          onClose={() => setViewingIndex(null)}
          onDelete={(id, path) => {
            onDelete(id, path);
            // If deleting last photo, close viewer
            if (entries.length <= 1) setViewingIndex(null);
          }}
        />
      )}
    </>
  );
}
