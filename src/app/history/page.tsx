"use client";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatDateFull } from "@/lib/date";
import { useHistoryDay } from "./_lib/use-history-day";
import { DateStrip, buildDateRange } from "./_components/DateStrip";
import { DayBreakdown } from "./_components/DayBreakdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { ClipboardList } from "lucide-react";

export default function HistoryPage() {
  const router = useRouter();
  const dates = useMemo(() => buildDateRange(60), []);
  const [selectedDate, setSelectedDate] = useState(dates[0]);

  const { items, checkIns, loading } = useHistoryDay(selectedDate);

  const completionMap = new Map(checkIns.map((c) => [c.routine_item_id, c.completed]));
  const total = items.length;
  const done = items.filter((i) => completionMap.get(i.id) === true).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-glow-bg">
      <div className="shrink-0 border-b border-glow-border bg-white/70 px-5 pb-3 pt-[env(safe-area-inset-top,14px)] flex items-center gap-3 backdrop-blur">
        <button
          onClick={() => router.back()}
          className="text-glow-muted text-xl leading-none touch-manipulation"
        >
          ‹
        </button>
        <div>
          <div className="font-display text-[22px] font-semibold tracking-[-0.01em] text-glow-text">History</div>
          <div className="text-xs text-glow-muted">Past routine check-ins</div>
        </div>
      </div>

      <DateStrip dates={dates} selectedDate={selectedDate} onSelect={setSelectedDate} />

      <div className="flex-1 overflow-y-auto px-3.5 py-4 scrollbar-none">
        <div className="mb-4">
          <div className="text-[17px] font-bold text-glow-text">{formatDateFull(selectedDate)}</div>
          {!loading && total > 0 && (
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 h-1.5 rounded-full bg-[#f0eaf5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-glow-primary transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="text-xs text-glow-muted font-medium shrink-0">
                {done}/{total} completed
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-20 rounded-2xl bg-[#f5f0f5] animate-pulse" />
            ))}
          </div>
        ) : total === 0 ? (
          <EmptyState icon={ClipboardList} message="No routine items found for this day." />
        ) : (
          <DayBreakdown items={items} completionMap={completionMap} />
        )}

        {!loading && total > 0 && done === 0 && (
          <div className="mt-4 text-center text-xs text-glow-muted">
            No check-ins recorded for this day
          </div>
        )}

        <div className="h-6" />
      </div>
    </div>
  );
}
