"use client";

function formatDayCardDate(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return {
    weekday: d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
    day: d.getDate(),
    monthYear: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
  };
}

/** Square date card — shows the date, not the photo */
export function DateCard({ date, count, onClick }: { date: string; count: number; onClick: () => void }) {
  const { weekday, day, monthYear } = formatDayCardDate(date);
  return (
    <button
      onClick={onClick}
      className="relative aspect-square overflow-hidden rounded-xl bg-glow-primary flex flex-col items-center justify-center gap-0.5 touch-manipulation active:opacity-80"
    >
      <div className="text-[10px] font-bold tracking-widest text-white/60">{weekday}</div>
      <div className="text-[32px] font-bold leading-none text-white">{day}</div>
      <div className="text-[10px] font-medium text-white/70 text-center px-2">{monthYear}</div>
      <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 rounded-full bg-black/25 px-1.5 py-0.5">
        <span className="text-[9px] text-white font-semibold">{count}</span>
        <span className="text-[9px]">📸</span>
      </div>
    </button>
  );
}

function formatShortDate(dateStr: string) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Square week card — shows "Week N" + date range */
export function WeekCard({
  weekNumber,
  startDate,
  endDate,
  count,
  onClick,
}: {
  weekNumber: number;
  startDate: string;
  endDate: string;
  count: number;
  onClick: () => void;
}) {
  const range = startDate === endDate
    ? formatShortDate(startDate)
    : `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
  return (
    <button
      onClick={onClick}
      className="relative aspect-square overflow-hidden rounded-xl bg-glow-primary flex flex-col items-center justify-center gap-1 touch-manipulation active:opacity-80"
    >
      <div className="text-[10px] font-bold tracking-widest text-white/60 uppercase">Week</div>
      <div className="text-[40px] font-bold leading-none text-white">{weekNumber}</div>
      <div className="text-[10px] font-medium text-white/70 text-center px-2">{range}</div>
      <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 rounded-full bg-black/25 px-1.5 py-0.5">
        <span className="text-[9px] text-white font-semibold">{count}</span>
        <span className="text-[9px]">📸</span>
      </div>
    </button>
  );
}
