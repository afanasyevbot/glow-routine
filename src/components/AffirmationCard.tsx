"use client";
import { AFFIRMATIONS } from "@/lib/constants";

function getDayOfYearIndex(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  return dayOfYear % AFFIRMATIONS.length;
}

export function AffirmationCard() {
  const aff = AFFIRMATIONS[getDayOfYearIndex()];

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[#e0c8e0] bg-white p-4 text-left">
      <div className="absolute left-0 right-0 top-0 h-[3px] rounded-t-2xl bg-glow-primary-light" />
      <div className="text-[10px] font-bold uppercase tracking-widest text-glow-primary-light mb-2">
        ✦ Daily affirmation
      </div>
      <div className="text-base font-medium text-glow-text leading-relaxed">
        {aff.icon}  {aff.text}
      </div>
    </div>
  );
}
