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

  // Zoom state
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  // isPinching drives the transition style — using state (not a ref) so the img re-renders
  const [isPinching, setIsPinching] = useState(false);
  const isZoomed = scale > 1;

  // Keep a ref to offset so gesture handlers never capture a stale closure value
  const offsetRef = useRef(offset);
  useEffect(() => { offsetRef.current = offset; }, [offset]);

  // Refs for gesture tracking
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const lastTapTime = useRef(0);
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartScale = useRef(1);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const dragStartPoint = useRef({ x: 0, y: 0 });

  // Reset zoom and delete confirm when changing photos — inline setters to avoid stale closure
  useEffect(() => {
    setConfirmDelete(false);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [index]);

  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  useSignedUrl(entries[index - 1]?.photo_path ?? "", index > 0);
  useSignedUrl(entries[index + 1]?.photo_path ?? "", index < entries.length - 1);

  function pinchDist(touches: React.TouchList) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStartDist.current = pinchDist(e.touches);
      pinchStartScale.current = scale;
      touchStartX.current = null;
      setIsPinching(true);
      return;
    }

    const now = Date.now();
    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;

    // Double-tap to toggle zoom
    if (now - lastTapTime.current < 300) {
      lastTapTime.current = 0;
      if (isZoomed) {
        setScale(1);
        setOffset({ x: 0, y: 0 });
      } else {
        setScale(2.5);
        setOffset({ x: 0, y: 0 });
      }
      return;
    }
    lastTapTime.current = now;

    touchStartX.current = x;
    touchStartY.current = y;
    // Read offset from ref so this callback never captures a stale value
    dragStartOffset.current = offsetRef.current;
    dragStartPoint.current = { x, y };
  }, [scale, isZoomed]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDist.current !== null) {
      e.preventDefault();
      const dist = pinchDist(e.touches);
      const newScale = Math.min(5, Math.max(1, pinchStartScale.current * (dist / pinchStartDist.current)));
      setScale(newScale);
      if (newScale <= 1) setOffset({ x: 0, y: 0 });
      return;
    }

    if (isZoomed && e.touches.length === 1 && touchStartX.current !== null) {
      e.preventDefault();
      const dx = e.touches[0].clientX - dragStartPoint.current.x;
      const dy = e.touches[0].clientY - dragStartPoint.current.y;
      setOffset({ x: dragStartOffset.current.x + dx, y: dragStartOffset.current.y + dy });
    }
  }, [isZoomed]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (pinchStartDist.current !== null && e.touches.length < 2) {
      pinchStartDist.current = null;
      setIsPinching(false);
      if (scale <= 1) {
        setScale(1);
        setOffset({ x: 0, y: 0 });
      }
      return;
    }

    // Swipe to navigate — only when not zoomed
    if (!isZoomed && touchStartX.current !== null && touchStartY.current !== null) {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      const dy = e.changedTouches[0].clientY - touchStartY.current;
      touchStartX.current = null;
      touchStartY.current = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx < 0 && index < entries.length - 1) setIndex(i => i + 1);
      if (dx > 0 && index > 0) setIndex(i => i - 1);
    } else {
      touchStartX.current = null;
      touchStartY.current = null;
    }
  }, [isZoomed, index, entries.length, scale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && !isZoomed) setIndex(i => Math.max(0, i - 1));
      if (e.key === "ArrowRight" && !isZoomed) setIndex(i => Math.min(entries.length - 1, i + 1));
      if (e.key === "Escape") {
        if (isZoomed) { setScale(1); setOffset({ x: 0, y: 0 }); } else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entries.length, onClose, isZoomed]);

  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top,16px)] pb-3">
        <button onClick={onClose} className="text-white text-sm font-medium px-2 py-1 touch-manipulation">
          ‹ Back
        </button>
        <div className="text-white/60 text-xs flex items-center gap-2">
          {isZoomed && <span className="text-white/40 text-[11px]">{Math.round(scale * 100)}%</span>}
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

      <div className="flex flex-1 items-center justify-center p-4 relative overflow-hidden">
        {!isZoomed && index > 0 && (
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
            className="max-h-full max-w-full rounded-xl object-contain select-none"
            draggable={false}
            style={{
              transform: `scale(${scale}) translate(${offset.x / scale}px, ${offset.y / scale}px)`,
              transition: isPinching ? "none" : "transform 0.15s ease",
              cursor: isZoomed ? "grab" : "default",
              touchAction: "none",
            }}
          />
        ) : (
          <div className="text-white/40 text-sm">Loading…</div>
        )}
        {!isZoomed && index < entries.length - 1 && (
          <button
            onClick={() => setIndex(i => i + 1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white text-lg touch-manipulation"
          >›</button>
        )}
      </div>

      <div className="flex items-center justify-between px-4 pb-[env(safe-area-inset-bottom,16px)]">
        {isZoomed ? (
          <button
            onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }}
            className="mx-auto text-white/60 text-xs py-2 touch-manipulation"
          >
            Tap to reset zoom
          </button>
        ) : (
          entries.length > 1 && (
            <div className="flex justify-center gap-1.5 w-full pb-2">
              {entries.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all touch-manipulation ${i === index ? "bg-white w-3" : "bg-white/40 w-1.5"}`}
                />
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
