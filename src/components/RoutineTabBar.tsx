"use client";
import { TABS, type Tab } from "@/lib/constants";

interface RoutineTabBarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  completedTabs?: Set<Tab>;
}

export function RoutineTabBar({ activeTab, onTabChange, completedTabs }: RoutineTabBarProps) {
  return (
    <div className="flex overflow-x-auto scrollbar-none border-b border-glow-border bg-white px-3.5">
      {(Object.entries(TABS) as [Tab, typeof TABS[Tab]][]).map(([key, val]) => {
        const isComplete = completedTabs?.has(key);
        return (
          <button
            key={key}
            onClick={() => onTabChange(key)}
            className={`shrink-0 px-2.5 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition ${
              activeTab === key
                ? "text-glow-primary border-glow-primary"
                : "text-glow-muted border-transparent"
            }`}
            aria-selected={activeTab === key}
            role="tab"
          >
            {val.label}{isComplete ? " ✓" : ""}
          </button>
        );
      })}
    </div>
  );
}
