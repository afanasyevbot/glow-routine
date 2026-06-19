import { TABS, type Tab } from "@/lib/constants";

const S = { width: 13, height: 13, viewBox: "0 0 20 20", fill: "none", stroke: "#a066a0", strokeWidth: "1.5", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function TabIcon({ tab }: { tab: Tab }) {
  switch (tab) {
    case "am":
      // Sunrise — half circle + rays
      return (
        <svg {...S}>
          <path d="M3 13h14" />
          <path d="M10 11a4 4 0 0 0-4-4" strokeOpacity="0" />
          <path d="M6 13a4 4 0 0 1 8 0" />
          <line x1="10" y1="4" x2="10" y2="6" />
          <line x1="4.5" y1="6.5" x2="5.9" y2="7.9" />
          <line x1="15.5" y1="6.5" x2="14.1" y2="7.9" />
        </svg>
      );
    case "supp-am":
      // Capsule + sun with rays above
      return (
        <svg {...S}>
          {/* Sun */}
          <circle cx="10" cy="5" r="2" />
          <line x1="10" y1="1.5" x2="10" y2="2.5" />
          <line x1="13.5" y1="5" x2="12.5" y2="5" />
          <line x1="6.5" y1="5" x2="7.5" y2="5" />
          <line x1="12.1" y1="2.4" x2="11.4" y2="3.1" />
          <line x1="7.9" y1="2.4" x2="8.6" y2="3.1" />
          <line x1="12.1" y1="7.6" x2="11.4" y2="6.9" />
          <line x1="7.9" y1="7.6" x2="8.6" y2="6.9" />
          {/* Capsule */}
          <rect x="3" y="10" width="14" height="5" rx="2.5" />
          <line x1="10" y1="10" x2="10" y2="15" />
        </svg>
      );
    case "supp-pm":
      // Capsule + crescent moon above
      return (
        <svg {...S}>
          <path d="M13 4a4 4 0 1 1-5.7 5.4A4 4 0 0 0 13 4z" />
          <rect x="3" y="13" width="14" height="5" rx="2.5" />
          <line x1="10" y1="13" x2="10" y2="18" />
        </svg>
      );
    case "pm":
      // Crescent moon
      return (
        <svg {...S}>
          <path d="M17 12.79A9 9 0 0 1 7.21 3a7 7 0 1 0 9.79 9.79z" />
        </svg>
      );
  }
}

interface SummaryCardProps {
  tab: Tab;
  done: number;
  total: number;
  pct: number;
  onClick: () => void;
}

export function SummaryCard({ tab, done, total, pct, onClick }: SummaryCardProps) {
  const t = TABS[tab];
  return (
    <button
      onClick={onClick}
      aria-label={`${t.label}: ${pct}% complete, ${done} of ${total} done. Tap to open.`}
      className="rounded-card border border-glow-border/70 bg-white shadow-soft p-3.5 text-left transition-transform duration-150 active:scale-[0.97]"
    >
      <div className="flex items-center gap-1.5 text-[11px] text-glow-muted mb-0.5">
        <TabIcon tab={tab} />
        {t.label}
      </div>
      <div className="font-display text-[22px] font-semibold text-gradient tabular-nums">{pct}%</div>
      <div className="text-[11px] text-glow-muted">{done} of {total} done</div>
      <div className="mt-2 h-[7px] overflow-hidden rounded-full bg-glow-primary-bg">
        <div className="h-full rounded-full bg-glow-gradient transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </button>
  );
}
