"use client";
import { useMemo, useState } from "react";
import type { JournalEntry } from "@/lib/db/journal";
import { DateCard, WeekCard } from "./photo-timeline/DateCard";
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

/** Groups entries by week number relative to the earliest entry. Week 1 = first 7 days. */
function groupByWeek(entries: JournalEntry[]): {
  weekNumber: number;
  startDate: string;
  endDate: string;
  entries: JournalEntry[];
}[] {
  if (entries.length === 0) return [];

  const sortedDates = [...entries].map((e) => e.date).sort();
  const firstDate = new Date(sortedDates[0] + "T12:00:00");

  const map = new Map<number, JournalEntry[]>();
  for (const entry of entries) {
    const d = new Date(entry.date + "T12:00:00");
    const daysDiff = Math.floor((d.getTime() - firstDate.getTime()) / 86400000);
    const week = Math.floor(daysDiff / 7) + 1;
    if (!map.has(week)) map.set(week, []);
    map.get(week)!.push(entry);
  }

  return Array.from(map.entries())
    .map(([weekNumber, weekEntries]) => {
      const weekDates = weekEntries.map((e) => e.date).sort();
      return { weekNumber, startDate: weekDates[0], endDate: weekDates[weekDates.length - 1], entries: weekEntries };
    })
    .sort((a, b) => b.weekNumber - a.weekNumber);
}

type Tab = "date" | "week";

export function PhotoTimeline({ entries, onDelete, onUpdateNote }: PhotoTimelineProps) {
  const [tab, setTab] = useState<Tab>("date");
  const [viewingDate, setViewingDate] = useState<string | null>(null);
  const [viewingWeek, setViewingWeek] = useState<number | null>(null);

  if (entries.length === 0) return null;

  const dateGroups = useMemo(() => groupByDate(entries), [entries]);
  const weekGroups = useMemo(() => groupByWeek(entries), [entries]);

  const activeGroup = tab === "date"
    ? dateGroups.find((g) => g.date === viewingDate)
    : null;
  const activeWeekGroup = tab === "week"
    ? weekGroups.find((g) => g.weekNumber === viewingWeek)
    : null;

  return (
    <>
      {/* Tabs */}
      <div className="flex gap-1 mb-3 rounded-xl bg-white/5 p-1">
        <button
          onClick={() => { setTab("date"); setViewingWeek(null); }}
          className={`flex-1 rounded-lg py-1.5 text-[13px] font-semibold transition-colors touch-manipulation ${
            tab === "date" ? "bg-glow-primary text-white" : "text-white/50"
          }`}
        >
          Exact Date
        </button>
        <button
          onClick={() => { setTab("week"); setViewingDate(null); }}
          className={`flex-1 rounded-lg py-1.5 text-[13px] font-semibold transition-colors touch-manipulation ${
            tab === "week" ? "bg-glow-primary text-white" : "text-white/50"
          }`}
        >
          By Week
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {tab === "date"
          ? dateGroups.map(({ date, entries: dayEntries }) => (
              <DateCard
                key={date}
                date={date}
                count={dayEntries.length}
                onClick={() => setViewingDate(date)}
              />
            ))
          : weekGroups.map(({ weekNumber, startDate, endDate, entries: weekEntries }) => (
              <WeekCard
                key={weekNumber}
                weekNumber={weekNumber}
                startDate={startDate}
                endDate={endDate}
                count={weekEntries.length}
                onClick={() => setViewingWeek(weekNumber)}
              />
            ))}
      </div>

      {/* Day viewer (date tab) */}
      {tab === "date" && viewingDate && activeGroup && (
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

      {/* Week viewer (week tab) */}
      {tab === "week" && viewingWeek !== null && activeWeekGroup && (
        <DayViewer
          date={activeWeekGroup.startDate}
          headerLabel={`Week ${activeWeekGroup.weekNumber}`}
          entries={activeWeekGroup.entries}
          onClose={() => setViewingWeek(null)}
          onDelete={(id, path) => {
            onDelete(id, path);
            if (activeWeekGroup.entries.length <= 1) setViewingWeek(null);
          }}
          onUpdateNote={onUpdateNote}
        />
      )}
    </>
  );
}
