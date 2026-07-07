"use client";
import React, { useState } from "react";
import { CATEGORIES } from "@/lib/constants";
import { CategoryIcon } from "@/components/CategoryIcon";
import ReplenishBadge from "@/components/ReplenishBadge";
import type { ReplenishInfo } from "@/lib/db/replenishment";

interface ChecklistItemProps {
  stepNum: number;
  name: string;
  category: string;
  dose: string;
  note?: string;
  completed: boolean;
  restDay?: boolean;
  restDayLabel?: string;
  replenish?: ReplenishInfo;
  dragHandle?: React.ReactNode;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ChecklistItem({
  stepNum, name, category, dose, note, completed, restDay, restDayLabel, replenish,
  dragHandle, onToggle, onEdit, onDelete,
}: ChecklistItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const cat = CATEGORIES[category as keyof typeof CATEGORIES] || CATEGORIES.other;

  return (
    <div className={`mb-2 overflow-hidden rounded-card border border-glow-border/70 shadow-soft ${restDay ? "opacity-50 bg-[#faf8f6]" : "bg-white"}`}>
      {/* Main row */}
      <div className="flex items-center gap-3 p-3">
        {dragHandle}
        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-glow-primary-bg text-[10px] font-bold text-glow-primary shrink-0">
          {stepNum}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 bg-gradient-to-br from-white/50 to-transparent ring-1 ring-black/[0.03] ${cat.bg}`}>
          <CategoryIcon category={category} size={20} />
        </div>
        <div
          className="flex-1 min-w-0 cursor-pointer rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-glow-primary"
          role="button"
          tabIndex={0}
          aria-expanded={expanded}
          aria-label={`${name} — tap to ${expanded ? "collapse" : "expand"} actions`}
          onClick={() => setExpanded((v) => !v)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpanded((v) => !v); } }}
        >
          <div className={`text-sm font-medium leading-tight ${completed ? "line-through text-glow-muted" : "text-glow-text"}`}>
            {name}
            {restDay && <span className="ml-1.5 inline-block rounded-full bg-[#f0e6f5] px-2 py-0.5 text-[10px] font-semibold text-glow-primary align-middle">Rest day</span>}
          </div>
          {restDay && <div className="text-[11px] text-glow-muted mt-0.5">{restDayLabel ?? "Skip today · every other day"}</div>}
          {dose && <div className="text-xs text-glow-muted mt-0.5">{dose}</div>}
          {note && <div className="text-[11px] text-[#b088b0] mt-0.5 italic">{note}</div>}
          {replenish && replenish.status !== "unknown" && (
            <div className="mt-1"><ReplenishBadge info={replenish} /></div>
          )}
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
              ? "scale-110 border-transparent bg-glow-gradient shadow-glow"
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

      {/* Expanded actions */}
      {expanded && (
        <div className="flex border-t border-glow-border">
          <button
            onClick={() => { setExpanded(false); onEdit(); }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-glow-primary active:bg-glow-primary-bg transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Edit
          </button>
          <div className="w-px bg-glow-border" />
          {confirmDelete ? (
            <button
              onClick={() => { setConfirmDelete(false); setExpanded(false); onDelete(); }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-red-500 bg-red-50 active:bg-red-100 transition"
            >
              Confirm delete
            </button>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-red-400 active:bg-red-50 transition"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}
