"use client";

import type { ReplenishInfo } from "@/lib/db/replenishment";

interface Props {
  info: ReplenishInfo;
  compact?: boolean;
}

export default function ReplenishBadge({ info, compact = false }: Props) {
  if (info.status === "unknown") {
    return compact ? null : (
      <span className="text-xs text-gray-400">tap ▸ start tracking</span>
    );
  }

  const { daysLeft, status } = info;

  const colors: Record<string, string> = {
    ok:       "bg-green-100 text-green-700",
    low:      "bg-amber-100 text-amber-700",
    critical: "bg-red-100  text-red-700",
  };

  const label =
    daysLeft === 0
      ? "Out today!"
      : daysLeft === 1
      ? "1 day left"
      : `${daysLeft}d left`;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${colors[status]}`}
    >
      {status === "critical" && <span>⚠️</span>}
      {label}
    </span>
  );
}
