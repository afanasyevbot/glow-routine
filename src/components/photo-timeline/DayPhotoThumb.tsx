"use client";
import { useEffect, useRef, useState } from "react";
import type { JournalEntry } from "@/lib/db/journal";
import { useSignedUrl } from "./url-cache";

/** Small photo grid thumbnail inside the day viewer */
export function DayPhotoThumb({ entry, onClick }: { entry: JournalEntry; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { rootMargin: "100px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const url = useSignedUrl(entry.photo_path, visible);

  return (
    <button
      ref={ref}
      onClick={onClick}
      className="relative aspect-square overflow-hidden rounded-xl bg-[#2a2a2a] touch-manipulation active:opacity-75"
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`Photo from ${entry.date}`}
          className="h-full w-full object-cover pointer-events-none select-none"
          loading="lazy"
          draggable={false}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-2xl text-white/30 pointer-events-none">📸</div>
      )}
    </button>
  );
}
