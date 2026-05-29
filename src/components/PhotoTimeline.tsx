"use client";
import { useMemo, useState } from "react";
import type { JournalEntry } from "@/lib/db/journal";
import { DateCard } from "./photo-timeline/DateCard";
import { DayViewer } from "./photo-timeline/DayViewer";

interface PhotoTimelineProps {
  entries: JournalEntry[];
  onDelete: (entryId: string, photoPath: string) => void;
  onUpdateNote: (entryId: string, note: string) => Promise<void>;
}

/** Groups entries by date, returns array sorted newest first */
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

/** Returns a map of date → "Week N" label, relative to the earliest entry date. */
function buildWeekLabels(entries: JournalEntry[]): Map<string, string> {
  if (entries.length === 0) return new Map();
  const firstDate = new Date([...entries].sort((a, b) => a.date.localeCompare(b.date))[0].date + "T12:00:00");
  const map = new Map<string, string>();
  for (const entry of entries) {
    if (map.has(entry.date)) continue;
    const d = new Date(entry.date + "T12:00:00");
    const daysDiff = Math.floor((d.getTime() - firstDate.getTime()) / 86400000);
    const week = Math.floor(daysDiff / 7) + 1;
    map.set(entry.date, `Week ${week}`);
  }
  return map;
}

export function PhotoTimeline({ entries, onDelete, onUpdateNote }: PhotoTimelineProps) {
  const [viewingDate, setViewingDate] = useState<string | null>(null);

  const groups = useMemo(() => groupByDate(entries), [entries]);
  const weekLabels = useMemo(() => buildWeekLabels(entries), [entries]);

  // Hooks must run unconditionally, so bail out only after they're called.
  if (entries.length === 0) return null;

  const activeGroup = groups.find((g) => g.date === viewingDate);

  return (
    <>
      <div className="grid grid-cols-3 gap-1.5">
        {groups.map(({ date, entries: dayEntries }) => (
          <DateCard
            key={date}
            date={date}
            count={dayEntries.length}
            weekLabel={weekLabels.get(date)}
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
