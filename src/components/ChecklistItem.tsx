"use client";
import { useRef, useState } from "react";
import { CATEGORIES } from "@/lib/constants";

interface ChecklistItemProps {
  stepNum: number;
  name: string;
  category: string;
  dose: string;
  note?: string;
  completed: boolean;
  restDay?: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ChecklistItem({
  stepNum, name, category, dose, note, completed, restDay, onToggle, onEdit, onDelete,
}: ChecklistItemProps) {
  const [swiped, setSwiped] = useState(false);
  const startX = useRef(0);
  const cat = CATEGORIES[category as keyof typeof CATEGORIES] || CATEGORIES.other;

  return (
    <div className={`relative mb-2 overflow-hidden rounded-card border border-glow-border ${restDay ? "opacity-50 bg-[#faf8f6]" : "bg-white"}`}>
      {/* Delete button behind */}
      <button
        onClick={onDelete}
        className={`absolute right-0 top-0 bottom-0 flex w-[74px] flex-col items-center justify-center bg-red-500 transition-opacity ${swiped ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        aria-label={`Delete ${name}`}
      >
        <span className="text-white text-xs font-semibold">🗑️</span>
        <span className="text-white text-xs font-semibold">Delete</span>
      </button>

      {/* Card inner */}
      <div
        className={`relative z-10 flex items-center gap-3 bg-white p-3 transition-transform duration-200 ${swiped ? "-translate-x-[74px]" : ""}`}
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - startX.current;
          if (dx < -50) setSwiped(true);
          else if (dx > 10) setSwiped(false);
        }}
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-glow-primary-bg text-[10px] font-bold text-glow-primary shrink-0">
          {stepNum}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg shrink-0 ${cat.bg}`}>
          {cat.icon}
        </div>
        <div className="flex-1 min-w-0 cursor-pointer" onClick={onEdit}>
          <div className={`text-sm font-medium leading-tight ${completed ? "line-through text-glow-muted" : "text-glow-text"}`}>
            {name}
            {restDay && <span className="ml-1.5 inline-block rounded-full bg-[#f0e6f5] px-2 py-0.5 text-[10px] font-semibold text-glow-primary align-middle">Rest day</span>}
          </div>
          {dose && <div className="text-xs text-glow-muted mt-0.5">{dose}</div>}
          {note && <div className="text-[11px] text-[#b088b0] mt-0.5 italic">{note}</div>}
        </div>
        <button
          onClick={restDay ? undefined : onToggle}
          className={`flex h-11 w-11 items-center justify-center shrink-0 -mr-2 ${restDay ? "pointer-events-none" : ""}`}
          role="checkbox"
          aria-checked={completed}
          aria-disabled={restDay}
          aria-label={restDay ? `${name} — rest day` : `Mark ${name} as ${completed ? "incomplete" : "complete"}`}
        >
          <div className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 transition-all duration-200 ${
            completed
              ? "scale-110 border-glow-primary bg-glow-primary"
              : "border-[#d4c4d4] bg-transparent"
          }`}>
            {completed && (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 5L4.5 7.5L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </button>
      </div>
    </div>
  );
}
