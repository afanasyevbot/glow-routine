import type { DailySummary } from "@/lib/db/summaries";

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
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
              ? "bg-glow-primary text-white"
              : d.pct > 0
              ? "bg-[#e0c8e0] text-glow-text"
              : "bg-[#f5f0f5] text-glow-muted"
          } ${d.isToday ? "ring-2 ring-glow-primary" : ""}`}
          title={`${d.label}: ${d.pct}%`}
        >
          {d.pct === 100 ? "✓" : ""}
        </div>
      ))}
    </div>
  );
}
