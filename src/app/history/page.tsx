"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { RoutineItem } from "@/lib/db/routines";
import { CheckIn } from "@/lib/db/checkins";

const TAB_LABELS: Record<string, string> = {
  am: "AM Skincare",
  pm: "PM Skincare",
  "supp-am": "AM Supplements",
  "supp-pm": "PM Supplements",
};

/** Build last N days as YYYY-MM-DD strings, newest first, starting from today */
function buildDateRange(days = 60): string[] {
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

function formatFull(dateStr: string) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });
}

export default function HistoryPage() {
  const router = useRouter();
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);

  // Date selection
  const dates = buildDateRange(60);
  const [selectedDate, setSelectedDate] = useState(dates[0]); // today
  const stripRef = useRef<HTMLDivElement>(null);

  // Data
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, [supabase]);

  // Load routine items once
  useEffect(() => {
    if (!userId) return;
    supabase
      .from("routine_items")
      .select("id, name, category, tab, step_order, is_active, dose, note")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("tab")
      .order("step_order")
      .then(({ data }: { data: RoutineItem[] | null }) => setItems(data ?? []));
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load check-ins for selected date
  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    supabase
      .from("check_ins")
      .select("id, routine_item_id, date, completed")
      .eq("user_id", userId)
      .eq("date", selectedDate)
      .then(({ data }: { data: CheckIn[] | null }) => {
        setCheckIns(data ?? []);
        setLoading(false);
      });
  }, [userId, selectedDate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Completion map: routine_item_id → completed
  const completionMap = new Map(checkIns.map((c) => [c.routine_item_id, c.completed]));

  // Group items by tab
  const tabs = ["am", "pm", "supp-am", "supp-pm"] as const;
  const byTab = Object.fromEntries(
    tabs.map((t) => [t, items.filter((i) => i.tab === t)])
  );

  // Overall stats for the selected day
  const total = items.length;
  const done = items.filter((i) => completionMap.get(i.id) === true).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  // Scroll selected date chip into view
  useEffect(() => {
    if (!stripRef.current) return;
    const chip = stripRef.current.querySelector("[data-selected='true']");
    chip?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [selectedDate]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-glow-bg">
      {/* Header */}
      <div className="shrink-0 border-b border-glow-border-strong bg-white px-5 pb-3 pt-[env(safe-area-inset-top,14px)] flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="text-glow-muted text-xl leading-none touch-manipulation"
        >
          ‹
        </button>
        <div>
          <div className="text-[20px] font-bold text-glow-text">History</div>
          <div className="text-xs text-glow-muted">Past routine check-ins</div>
        </div>
      </div>

      {/* Date strip */}
      <div
        ref={stripRef}
        className="shrink-0 flex gap-2 overflow-x-auto scrollbar-none px-3.5 py-3 bg-white border-b border-glow-border-strong"
      >
        {dates.map((d, idx) => {
          const { day, num, month } = formatShort(d);
          const isSelected = d === selectedDate;
          const isToday = idx === 0;
          return (
            <button
              key={d}
              data-selected={isSelected}
              onClick={() => setSelectedDate(d)}
              className={`shrink-0 flex flex-col items-center rounded-xl px-3 py-2 transition touch-manipulation ${
                isSelected
                  ? "bg-glow-primary text-white"
                  : "bg-[#f5f0f5] text-glow-muted"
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

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 scrollbar-none">
        {/* Day title + stats */}
        <div className="mb-4">
          <div className="text-[17px] font-bold text-glow-text">{formatFull(selectedDate)}</div>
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
          <div className="text-center text-glow-muted text-sm py-12">
            <div className="text-4xl mb-3">📋</div>
            No routine items found.
          </div>
        ) : (
          <div className="space-y-3">
            {tabs.map((tab) => {
              const tabItems = byTab[tab];
              if (tabItems.length === 0) return null;
              const tabDone = tabItems.filter((i) => completionMap.get(i.id) === true).length;
              return (
                <div key={tab} className="rounded-2xl bg-white border border-glow-border overflow-hidden">
                  {/* Tab header */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-glow-border bg-[#faf8fc]">
                    <span className="text-[12px] font-semibold text-glow-text">{TAB_LABELS[tab]}</span>
                    <span className={`text-[11px] font-medium ${tabDone === tabItems.length ? "text-green-600" : "text-glow-muted"}`}>
                      {tabDone}/{tabItems.length}
                      {tabDone === tabItems.length && " ✓"}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="divide-y divide-glow-border">
                    {tabItems.map((item) => {
                      const completed = completionMap.get(item.id) === true;
                      const checked = completionMap.has(item.id); // was it even tracked?
                      return (
                        <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                          {/* Status icon */}
                          <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                            completed
                              ? "bg-glow-primary text-white"
                              : checked
                              ? "bg-red-100 text-red-400"
                              : "bg-[#f0eaf5] text-glow-muted"
                          }`}>
                            {completed ? "✓" : checked ? "✗" : "–"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-[13px] font-medium truncate ${completed ? "text-glow-text" : "text-glow-muted"}`}>
                              {item.name}
                            </div>
                            {item.dose && (
                              <div className="text-[11px] text-glow-muted truncate">{item.dose}</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* No data note */}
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
