"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSignedUrl, type JournalEntry } from "@/lib/db/journal";
import { formatDateMedium } from "@/lib/date";

interface PhotoTimelineProps {
  entries: JournalEntry[];
  onDelete: (entryId: string, photoPath: string) => void;
  onUpdateNote: (entryId: string, note: string) => Promise<void>;
}

/**
 * LRU cache for signed URLs so we don't re-fetch on re-render. Capped to
 * keep memory bounded — a journal with thousands of photos would otherwise
 * accumulate URLs forever in this module-level Map.
 *
 * JS Map preserves insertion order, so re-inserting on access moves the
 * key to the most-recent position; we evict the oldest when over cap.
 */
const URL_CACHE_CAP = 250;
const urlCache = new Map<string, string>();
function cacheGet(key: string): string | undefined {
  const v = urlCache.get(key);
  if (v !== undefined) {
    urlCache.delete(key);
    urlCache.set(key, v);
  }
  return v;
}
function cacheSet(key: string, value: string) {
  if (urlCache.has(key)) urlCache.delete(key);
  urlCache.set(key, value);
  if (urlCache.size > URL_CACHE_CAP) {
    const oldest = urlCache.keys().next().value;
    if (oldest !== undefined) urlCache.delete(oldest);
  }
}

function useSignedUrl(photoPath: string, shouldLoad: boolean) {
  const [url, setUrl] = useState<string | undefined>(() => cacheGet(photoPath));

  useEffect(() => {
    const cached = cacheGet(photoPath);
    setUrl(cached);
    if (!shouldLoad || cached || !photoPath) return;

    let cancelled = false;
    const supabase = createClient();
    getSignedUrl(supabase, photoPath).then((signedUrl) => {
      if (cancelled || !signedUrl) return;
      cacheSet(photoPath, signedUrl);
      setUrl(signedUrl);
    });
    return () => { cancelled = true; };
  }, [photoPath, shouldLoad]);

  return url;
}

/** Groups entries by date, returns array of { date, entries } sorted newest first */
function groupByDate(entries: JournalEntry[]): { date: string; entries: JournalEntry[] }[] {
  const map = new Map<string, JournalEntry[]>();
  for (const entry of entries) {
    if (!map.has(entry.date)) map.set(entry.date, []);
    map.get(entry.date)!.push(entry);
  }
  return Array.from(map.entries())
    .map(([date, entries]) => ({ date, entries }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

function formatDayCardDate(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return {
    weekday: d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
    day: d.getDate(),
    monthYear: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
  };
}

/** Square date card — shows the date, not the photo */
function DateCard({ date, count, onClick }: { date: string; count: number; onClick: () => void }) {
  const { weekday, day, monthYear } = formatDayCardDate(date);
  return (
    <button
      onClick={onClick}
      className="relative aspect-square overflow-hidden rounded-xl bg-glow-primary flex flex-col items-center justify-center gap-0.5 touch-manipulation active:opacity-80"
    >
      <div className="text-[10px] font-bold tracking-widest text-white/60">{weekday}</div>
      <div className="text-[32px] font-bold leading-none text-white">{day}</div>
      <div className="text-[10px] font-medium text-white/70 text-center px-2">{monthYear}</div>
      <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 rounded-full bg-black/25 px-1.5 py-0.5">
        <span className="text-[9px] text-white font-semibold">{count}</span>
        <span className="text-[9px]">📸</span>
      </div>
    </button>
  );
}

/** Small photo grid thumbnail inside the day viewer */
function DayPhotoThumb({ entry, onClick }: { entry: JournalEntry; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { rootMargin: "100px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const url = useSignedUrl(entry.photo_path, visible);

  return (
    <button
      ref={ref}
      onClick={onClick}
      className="relative aspect-square overflow-hidden rounded-xl bg-[#2a2a2a] touch-manipulation active:opacity-75"
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`Photo from ${entry.date}`}
          className="h-full w-full object-cover pointer-events-none select-none"
          loading="lazy"
          draggable={false}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-2xl text-white/30 pointer-events-none">📸</div>
      )}
    </button>
  );
}

/** Full-screen single-photo viewer with swipe navigation (scoped to a day's entries) */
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

/** Full-screen day sheet: photo grid + skin journal note */
function DayViewer({
  date,
  entries,
  onClose,
  onDelete,
  onUpdateNote,
}: {
  date: string;
  entries: JournalEntry[];
  onClose: () => void;
  onDelete: (entryId: string, photoPath: string) => void;
  onUpdateNote: (entryId: string, note: string) => Promise<void>;
}) {
  const [viewingPhotoIndex, setViewingPhotoIndex] = useState<number | null>(null);
  // Use the first entry's note as the "day note"
  const firstEntry = entries[0];
  const [note, setNote] = useState(firstEntry?.note ?? "");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);

  const headerDate = formatDateMedium(date);

  // When photo is deleted and it was the one we were viewing, adjust index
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

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && viewingPhotoIndex === null) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, viewingPhotoIndex]);

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col bg-[#0f0f0f]">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 pt-[env(safe-area-inset-top,16px)] pb-3 border-b border-white/10">
          <button onClick={onClose} className="text-white/70 text-sm font-medium py-2 pr-4 touch-manipulation">
            ✕ Close
          </button>
          <div className="text-white font-semibold text-[15px]">{headerDate}</div>
          <div className="w-16" />{/* spacer */}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-[env(safe-area-inset-bottom,24px)]">
          {/* Photos grid */}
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

          {/* Skin journal note */}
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

      {/* Fullscreen single-photo viewer */}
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

export function PhotoTimeline({ entries, onDelete, onUpdateNote }: PhotoTimelineProps) {
  const [viewingDate, setViewingDate] = useState<string | null>(null);

  if (entries.length === 0) return null;

  const groups = groupByDate(entries);
  const activeGroup = groups.find((g) => g.date === viewingDate);

  return (
    <>
      {/* Date grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {groups.map(({ date, entries: dayEntries }) => (
          <DateCard
            key={date}
            date={date}
            count={dayEntries.length}
            onClick={() => setViewingDate(date)}
          />
        ))}
      </div>

      {/* Day viewer sheet */}
      {viewingDate && activeGroup && (
        <DayViewer
          date={viewingDate}
          entries={activeGroup.entries}
          onClose={() => setViewingDate(null)}
          onDelete={(id, path) => {
            onDelete(id, path);
            // If that was the last photo for this day, close the viewer
            if (activeGroup.entries.length <= 1) setViewingDate(null);
          }}
          onUpdateNote={onUpdateNote}
        />
      )}
    </>
  );
}
