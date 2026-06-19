"use client";
import type { RoutineItem } from "@/lib/db/routines";

const TAB_LABELS: Record<string, string> = {
  am: "AM Skincare",
  pm: "PM Skincare",
  "supp-am": "AM Supplements",
  "supp-pm": "PM Supplements",
};

const TABS = ["am", "pm", "supp-am", "supp-pm"] as const;

export function DayBreakdown({
  items,
  completionMap,
}: {
  items: RoutineItem[];
  completionMap: Map<string, boolean>;
}) {
  const byTab = Object.fromEntries(
    TABS.map((t) => [t, items.filter((i) => i.tab === t)])
  );

  return (
    <div className="space-y-3">
      {TABS.map((tab) => {
        const tabItems = byTab[tab];
        if (tabItems.length === 0) return null;
        const tabDone = tabItems.filter((i) => completionMap.get(i.id) === true).length;
        return (
          <div key={tab} className="rounded-card bg-white border border-glow-border/70 shadow-soft overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-glow-border bg-[#faf8fc]">
              <span className="text-[12px] font-semibold text-glow-text">{TAB_LABELS[tab]}</span>
              <span className={`text-[11px] font-medium ${tabDone === tabItems.length ? "text-green-600" : "text-glow-muted"}`}>
                {tabDone}/{tabItems.length}
                {tabDone === tabItems.length && " ✓"}
              </span>
            </div>

            <div className="divide-y divide-glow-border">
              {tabItems.map((item) => {
                const completed = completionMap.get(item.id) === true;
                const tracked = completionMap.has(item.id);
                return (
                  <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                    <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      completed
                        ? "bg-glow-primary text-white"
                        : tracked
                        ? "bg-red-100 text-red-400"
                        : "bg-[#f0eaf5] text-glow-muted"
                    }`}>
                      {completed ? "✓" : tracked ? "✗" : "–"}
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
  );
}
