import type { DailySummary } from "@/lib/db/summaries";
import { dateKey } from "@/lib/date";

interface StreakGridProps {
  summaries: DailySummary[];
}

export function StreakGrid({ summaries }: StreakGridProps) {
  // Build a map for quick lookup
  const map = new Map(summaries.map((s) => [s.date, s]));

  // Generate last 30 days
  const days = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dateKey(d);
    const summary = map.get(key);
    days.push({
      date: key,
      pct: summary?.completion_pct ?? 0,
      isToday: i === 0,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    });
  }

  return (
    <div className="grid grid-cols-7 gap-1.5">
      {days.map((d) => (
        <div
          key={d.date}
          className={`aspect-square rounded-lg flex items-center justify-center text-[10px] font-medium ${
            d.pct === 100
              ? "bg-glow-gradient text-white shadow-glow"
              : d.pct > 0
              ? "bg-[#e0c8e0] text-glow-text"
              : "bg-glow-primary-bg text-glow-muted"
          } ${d.isToday ? "ring-2 ring-glow-primary ring-offset-1 ring-offset-white" : ""}`}
          title={`${d.label}: ${d.pct}%`}
        >
          {d.pct === 100 ? "✓" : ""}
        </div>
      ))}
    </div>
  );
}
