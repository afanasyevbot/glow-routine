"use client";
import type { WeeklyReportData } from "@/lib/weekly-report";
import { Card } from "@/components/ui/Card";

const TREND_LABEL = { up: "Trending up!", down: "Room to grow", flat: "Holding steady" };
const TREND_ICON = { up: "\u2191", down: "\u2193", flat: "\u2192" };

export function WeeklyReport({ report }: { report: WeeklyReportData }) {
  return (
    <Card className="mb-3 relative overflow-hidden">
      <div className="absolute left-0 right-0 top-0 h-[3px] rounded-t-[13px] bg-gradient-to-r from-glow-primary to-glow-primary-light" />
      <div className="text-[10px] font-bold uppercase tracking-widest text-glow-primary-light mb-3 mt-1">
        Weekly Recap
      </div>
      <div className="grid grid-cols-3 gap-3 text-center mb-3">
        <div>
          <div className="text-xl font-bold text-glow-primary">{report.avgCompletion}%</div>
          <div className="text-[10px] text-glow-muted">Avg completion</div>
        </div>
        <div>
          <div className="text-xl font-bold text-glow-primary">{report.perfectDays}</div>
          <div className="text-[10px] text-glow-muted">Perfect days</div>
        </div>
        <div>
          <div className="text-xl font-bold text-glow-primary">{report.streak}</div>
          <div className="text-[10px] text-glow-muted">Day streak</div>
        </div>
      </div>
      <div className="text-center text-xs font-medium text-glow-muted">
        {report.totalCompleted} of {report.totalItems} items completed · {TREND_ICON[report.trend]} {TREND_LABEL[report.trend]}
      </div>
    </Card>
  );
}
