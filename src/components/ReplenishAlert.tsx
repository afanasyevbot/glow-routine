"use client";

import { getLowStockItems } from "@/lib/db/replenishment";
import type { RoutineItem } from "@/lib/db/routines";

interface ReplenishAlertProps {
  items: RoutineItem[];
}

export function ReplenishAlert({ items }: ReplenishAlertProps) {
  const lowItems = getLowStockItems(items);

  if (lowItems.length === 0) return null;

  return (
    <div className="mb-3 rounded-xl border border-glow-border bg-white px-4 py-3">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="text-base leading-none">🛍️</span>
        <span className="text-[13px] font-semibold text-glow-text">Running Low</span>
      </div>

      <ul className="flex flex-col gap-2">
        {lowItems.map((item) => {
          const isCritical = item.replenish.status === "critical";
          const daysLeft = item.replenish.daysLeft;

          return (
            <li key={item.id} className="flex items-center justify-between gap-2">
              <span className="text-[13px] text-glow-text truncate flex-1">{item.name}</span>

              <div className="flex items-center gap-2 shrink-0">
                {daysLeft !== null && (
                  <span
                    className={[
                      "rounded-full px-2 py-0.5 text-[11px] font-medium",
                      isCritical
                        ? "bg-red-100 text-red-600"
                        : "bg-amber-100 text-amber-600",
                    ].join(" ")}
                  >
                    {daysLeft}d left
                  </span>
                )}

                {item.purchase_url && (
                  <a
                    href={item.purchase_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12px] font-medium text-glow-primary underline-offset-2 hover:underline active:opacity-70"
                  >
                    Reorder
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
