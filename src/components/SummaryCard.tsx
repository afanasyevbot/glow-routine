import { TABS, type Tab } from "@/lib/constants";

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
      className="rounded-xl border border-glow-border bg-white p-3 text-left active:opacity-75"
    >
      <div className="text-[11px] text-glow-muted">{t.icon} {t.label}</div>
      <div className="text-lg font-semibold text-glow-primary">{pct}%</div>
      <div className="text-[11px] text-glow-muted">{done} of {total} done</div>
      <div className="mt-2 h-[7px] overflow-hidden rounded bg-[#f0e6f5]">
        <div className="h-full rounded bg-glow-primary transition-[width] duration-400" style={{ width: `${pct}%` }} />
      </div>
    </button>
  );
}
