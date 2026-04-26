"use client";
import { useState } from "react";
import type { JournalEntry } from "@/lib/db/journal";
import { DateCard } from "./photo-timeline/DateCard";
import { DayViewer } from "./photo-timeline/DayViewer";

interface PhotoTimelineProps {
  entries: JournalEntry[];
  onDelete: (entryId: string, photoPath: string) => void;
  onUpdateNote: (entryId: string, note: string) => Promise<void>;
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

export function PhotoTimeline({ entries, onDelete, onUpdateNote }: PhotoTimelineProps) {
  const [viewingDate, setViewingDate] = useState<string | null>(null);

  if (entries.length === 0) return null;

  const groups = groupByDate(entries);
  const activeGroup = groups.find((g) => g.date === viewingDate);

  return (
    <>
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

      {viewingDate && activeGroup && (
        <DayViewer
          date={viewingDate}
          entries={activeGroup.entries}
          onClose={() => setViewingDate(null)}
          onDelete={(id, path) => {
            onDelete(id, path);
            if (activeGroup.entries.length <= 1) setViewingDate(null);
          }}
          onUpdateNote={onUpdateNote}
        />
      )}
    </>
  );
}
