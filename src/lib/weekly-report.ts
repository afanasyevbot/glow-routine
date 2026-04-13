import type { DailySummary } from "@/lib/db/summaries";

export interface WeeklyReportData {
  totalDays: number;
  perfectDays: number;
  avgCompletion: number;
  totalCompleted: number;
  totalItems: number;
  streak: number;
  trend: "up" | "down" | "flat";
}

export function computeWeeklyReport(
  summaries: DailySummary[],
  streak: number,
): WeeklyReportData | null {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun

  // Show on Sundays only
  if (dayOfWeek !== 0) return null;

  const thisWeek = summaries.filter((s) => {
    const d = new Date(s.date + "T12:00:00");
    const diff = (today.getTime() - d.getTime()) / 86400000;
    return diff >= 0 && diff < 7;
  });

  const prevWeek = summaries.filter((s) => {
    const d = new Date(s.date + "T12:00:00");
    const diff = (today.getTime() - d.getTime()) / 86400000;
    return diff >= 7 && diff < 14;
  });

  if (thisWeek.length === 0) return null;

  const avgThis = thisWeek.reduce((s, d) => s + d.completion_pct, 0) / thisWeek.length;
  const avgPrev = prevWeek.length > 0
    ? prevWeek.reduce((s, d) => s + d.completion_pct, 0) / prevWeek.length
    : avgThis;

  const trend: "up" | "down" | "flat" =
    avgThis > avgPrev + 5 ? "up" : avgThis < avgPrev - 5 ? "down" : "flat";

  return {
    totalDays: thisWeek.length,
    perfectDays: thisWeek.filter((s) => s.is_perfect_day).length,
    avgCompletion: Math.round(avgThis),
    totalCompleted: thisWeek.reduce((s, d) => s + d.completed_items, 0),
    totalItems: thisWeek.reduce((s, d) => s + d.total_items, 0),
    streak,
    trend,
  };
}
