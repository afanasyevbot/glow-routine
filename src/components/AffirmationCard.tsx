"use client";
import { useState } from "react";
import { AFFIRMATIONS } from "@/lib/constants";

function getDayOfYearIndex(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  return dayOfYear % AFFIRMATIONS.length;
}

export function AffirmationCard() {
  const [idx, setIdx] = useState(() => getDayOfYearIndex());
  const aff = AFFIRMATIONS[idx];

  return (
    <button
      onClick={() => setIdx((i) => (i + 1) % AFFIRMATIONS.length)}
      className="relative w-full overflow-hidden rounded-2xl border border-[#e0c8e0] bg-white p-4 text-left active:opacity-75"
    >
      <div className="absolute left-0 right-0 top-0 h-[3px] rounded-t-2xl bg-glow-primary-light" />
      <div className="text-[10px] font-bold uppercase tracking-widest text-glow-primary-light mb-2">
        ✦ Daily affirmation
      </div>
      <div className="text-base font-medium text-glow-text leading-relaxed transition-opacity duration-150">
        {aff.icon}  {aff.text}
      </div>
      <div className="flex items-center justify-between mt-2.5">
        <span className="text-[11px] text-glow-primary-light">Tap for a new one</span>
        <div className="flex gap-1">
          {AFFIRMATIONS.slice(0, 7).map((_, i) => (
            <div key={i} className={`h-1.5 w-1.5 rounded-full ${i === idx % 7 ? "bg-glow-primary-light" : "bg-[#e0c8e0]"}`} />
          ))}
        </div>
      </div>
    </button>
  );
}
