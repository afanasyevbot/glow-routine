"use client";
import { useState } from "react";
import type { JournalEntry } from "@/lib/db/journal";

interface PhotoTimelineProps {
  entries: JournalEntry[];
  onDelete: (entryId: string, photoPath: string) => void;
}

export function PhotoTimeline({ entries, onDelete }: PhotoTimelineProps) {
  const [viewingEntry, setViewingEntry] = useState<JournalEntry | null>(null);

  if (entries.length === 0) return null;

  return (
    <>
      {/* Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {entries.map((entry) => (
          <button
            key={entry.id}
            onClick={() => setViewingEntry(entry)}
            className="relative aspect-square overflow-hidden rounded-xl bg-[#f5f0f5]"
          >
            {entry.signedUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={entry.signedUrl}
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
            {viewingEntry.signedUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={viewingEntry.signedUrl}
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
