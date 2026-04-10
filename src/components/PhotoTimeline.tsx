"use client";
import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSignedUrl, type JournalEntry } from "@/lib/db/journal";

interface PhotoTimelineProps {
  entries: JournalEntry[];
  onDelete: (entryId: string, photoPath: string) => void;
}

/** Cache signed URLs in memory so we don't re-fetch on re-render */
const urlCache = new Map<string, string>();

function useSignedUrl(photoPath: string, shouldLoad: boolean) {
  const [url, setUrl] = useState<string | undefined>(urlCache.get(photoPath));

  useEffect(() => {
    if (!shouldLoad || url) return;
    let cancelled = false;
    const supabase = createClient();
    getSignedUrl(supabase, photoPath).then((signedUrl) => {
      if (cancelled || !signedUrl) return;
      urlCache.set(photoPath, signedUrl);
      setUrl(signedUrl);
    });
    return () => { cancelled = true; };
  }, [photoPath, shouldLoad, url]);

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
      className="relative aspect-square overflow-hidden rounded-xl bg-[#f5f0f5]"
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`Selfie from ${entry.date}`}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-2xl">📸</div>
      )}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent px-1.5 pb-1 pt-4">
        <div className="text-[10px] text-white font-medium">
          {new Date(entry.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </div>
      </div>
    </button>
  );
}

export function PhotoTimeline({ entries, onDelete }: PhotoTimelineProps) {
  const [viewingEntry, setViewingEntry] = useState<JournalEntry | null>(null);
  const viewerUrl = useSignedUrl(viewingEntry?.photo_path ?? "", !!viewingEntry);

  if (entries.length === 0) return null;

  return (
    <>
      {/* Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {entries.map((entry) => (
          <PhotoThumbnail
            key={entry.id}
            entry={entry}
            onClick={() => setViewingEntry(entry)}
          />
        ))}
      </div>

      {/* Full-screen viewer */}
      {viewingEntry && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black"
          onClick={() => setViewingEntry(null)}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <button onClick={() => setViewingEntry(null)} className="text-white text-sm font-medium">
              ✕ Close
            </button>
            <div className="text-white text-sm">
              {new Date(viewingEntry.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric" })}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(viewingEntry.id, viewingEntry.photo_path);
                setViewingEntry(null);
              }}
              className="text-red-400 text-sm font-medium"
            >
              Delete
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center p-4">
            {viewerUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={viewerUrl}
                alt={`Selfie from ${viewingEntry.date}`}
                className="max-h-full max-w-full rounded-xl object-contain"
              />
            )}
          </div>
          {viewingEntry.note && (
            <div className="px-4 pb-6 text-center text-sm text-white/80">{viewingEntry.note}</div>
          )}
        </div>
      )}
    </>
  );
}
