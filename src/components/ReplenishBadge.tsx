"use client";

import { AlertTriangle } from "lucide-react";
import type { ReplenishInfo } from "@/lib/db/replenishment";

interface Props {
  info: ReplenishInfo;
}

export default function ReplenishBadge({ info }: Props) {
  const { daysLeft, status } = info;

  const colors: Record<string, string> = {
    ok:       "bg-green-100 text-green-700",
    low:      "bg-amber-100 text-amber-700",
    critical: "bg-red-100  text-red-700",
  };

  const label =
    daysLeft === 0 ? "Out today!" :
    daysLeft === 1 ? "1 day left" :
    `${daysLeft}d left`;

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${colors[status]}`}>
      {status === "critical" && <AlertTriangle size={12} aria-hidden />}
      {label}
    </span>
  );
}
