"use client";
import { useEffect, useRef, type ReactNode } from "react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        ref={sheetRef}
        className="w-full max-w-app rounded-t-sheet bg-glow-bg px-4 pb-[calc(24px+env(safe-area-inset-bottom,0px))] pt-4"
      >
        <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-[#c7c7cc]" />
        <h2 className="mb-3.5 text-[17px] font-semibold text-glow-text">{title}</h2>
        {children}
      </div>
    </div>
  );
}
