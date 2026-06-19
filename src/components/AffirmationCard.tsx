"use client";
import { MORNING_AFFIRMATIONS, EVENING_VERSES } from "@/lib/constants";

function getDayIndex(pool: { icon: string; text: string }[]): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return dayOfYear % pool.length;
}

export function AffirmationCard() {
  const isMorning = new Date().getHours() < 12;
  const pool = isMorning ? MORNING_AFFIRMATIONS : EVENING_VERSES;
  const aff = pool[getDayIndex(pool)];
  const label = isMorning ? "✦ Morning affirmation" : "✦ Evening Bible verse";

  return (
    <div className="relative w-full overflow-hidden rounded-sheet border border-glow-border/70 bg-glow-gradient-soft p-4 text-left shadow-soft">
      <div className="absolute left-0 right-0 top-0 h-1 bg-glow-gradient" />
      <div className="text-[10px] font-bold uppercase tracking-widest text-glow-primary mb-2">
        {label}
      </div>
      <div className="text-base font-medium text-glow-text leading-relaxed">
        {aff.text}
      </div>
    </div>
  );
}
