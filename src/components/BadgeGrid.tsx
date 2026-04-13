"use client";
import type { BadgeState } from "@/lib/badges";
import { BadgeIcon } from "@/components/BadgeIcon";

export function BadgeGrid({ badges }: { badges: BadgeState[] }) {
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <div>
      <div className="flex items-center gap-2 mb-2 mx-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-glow-muted">
          Badges ({earnedCount}/{badges.length})
        </span>
        <div className="flex-1 h-px bg-glow-border" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {badges.map((badge) => (
          <div
            key={badge.id}
            className={`rounded-xl border p-3 text-center transition ${
              badge.earned
                ? "border-glow-primary bg-white shadow-sm"
                : "border-glow-border bg-[#faf8f6] opacity-50"
            }`}
          >
            <div className="flex justify-center mb-1.5">
              <BadgeIcon icon={badge.icon} earned={badge.earned} color={badge.color} size={30} />
            </div>
            <div className="text-[11px] font-semibold text-glow-text leading-tight">{badge.name}</div>
            <div className="text-[9px] text-glow-muted mt-0.5 leading-tight">{badge.description}</div>
            {!badge.earned && (
              <div className="mt-2 h-[4px] rounded-full bg-[#f0e6f5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-glow-primary transition-[width] duration-500"
                  style={{ width: `${Math.round(badge.progress * 100)}%` }}
                />
              </div>
            )}
            {badge.earned && (
              <div className="mt-1.5 text-[9px] font-semibold text-glow-primary">Earned!</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
