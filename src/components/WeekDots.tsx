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
          <div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[13px] transition-transform ${
            d.pct === 100 ? "bg-glow-gradient text-white shadow-glow" :
            d.pct > 0 ? "bg-[#e0c8e0]" : "bg-glow-primary-bg"
          } ${d.isToday ? "ring-2 ring-glow-primary ring-offset-1 ring-offset-white scale-105" : ""}`}>
            {d.pct === 100 ? "✓" : d.pct > 0 ? "·" : ""}
          </div>
        </div>
      ))}
    </div>
  );
}
