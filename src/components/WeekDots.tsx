interface WeekDay {
  letter: string;
  pct: number;
  isToday: boolean;
}

export function WeekDots({ days }: { days: WeekDay[] }) {
  return (
    <div className="flex justify-between gap-1.5">
      {days.map((d, i) => (
        <div key={i} className="flex-1 text-center">
          <div className="text-[10px] text-glow-muted mb-1">{d.letter}</div>
          <div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[13px] ${
            d.pct === 100 ? "bg-glow-primary text-white" :
            d.pct > 0 ? "bg-[#e0c8e0]" : "bg-[#f5f0f5]"
          } ${d.isToday ? "ring-2 ring-glow-primary" : ""}`}>
            {d.pct === 100 ? "✓" : d.pct > 0 ? "·" : ""}
          </div>
        </div>
      ))}
    </div>
  );
}
