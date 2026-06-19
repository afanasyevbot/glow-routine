"use client";
import { useEffect, useRef } from "react";

/** Build last N days as YYYY-MM-DD strings, newest first, starting from today */
export function buildDateRange(days = 60): string[] {
  const result: string[] = [];
  const d = new Date();
  for (let i = 0; i < days; i++) {
    const dt = new Date(d);
    dt.setDate(d.getDate() - i);
    result.push(dt.toISOString().slice(0, 10));
  }
  return result;
}

function formatShort(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return {
    day: d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 1),
    num: d.getDate(),
    month: d.toLocaleDateString("en-US", { month: "short" }),
  };
}

export function DateStrip({
  dates,
  selectedDate,
  onSelect,
}: {
  dates: string[];
  selectedDate: string;
  onSelect: (d: string) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!stripRef.current) return;
    const chip = stripRef.current.querySelector("[data-selected='true']");
    chip?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [selectedDate]);

  return (
    <div
      ref={stripRef}
      className="shrink-0 flex gap-2 overflow-x-auto scrollbar-none px-3.5 py-3 bg-white/70 border-b border-glow-border backdrop-blur"
    >
      {dates.map((d, idx) => {
        const { day, num, month } = formatShort(d);
        const isSelected = d === selectedDate;
        const isToday = idx === 0;
        return (
          <button
            key={d}
            data-selected={isSelected}
            onClick={() => onSelect(d)}
            className={`shrink-0 flex flex-col items-center rounded-xl px-3 py-2 transition touch-manipulation ${
              isSelected ? "bg-glow-primary text-white" : "bg-[#f5f0f5] text-glow-muted"
            }`}
          >
            <span className={`text-[9px] font-medium uppercase tracking-wide ${isSelected ? "text-white/80" : "text-glow-muted"}`}>
              {isToday ? "Today" : day}
            </span>
            <span className={`text-[16px] font-bold leading-tight ${isSelected ? "text-white" : "text-glow-text"}`}>
              {num}
            </span>
            <span className={`text-[8px] ${isSelected ? "text-white/70" : "text-glow-muted"}`}>
              {month}
            </span>
          </button>
        );
      })}
    </div>
  );
}
