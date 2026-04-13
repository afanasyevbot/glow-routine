"use client";
import { useState } from "react";
import { renderRoutineCard, shareRoutineCard } from "@/lib/share";
import { Button } from "@/components/ui/Button";
import type { RoutineItem } from "@/lib/db/routines";

interface ShareCardProps {
  displayName: string;
  items: RoutineItem[];
  streak: number;
}

export function ShareCard({ displayName, items, streak }: ShareCardProps) {
  const [sharing, setSharing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  async function handleShare() {
    setSharing(true);
    try {
      const blob = await renderRoutineCard(displayName, items, streak);
      // Show preview
      const url = URL.createObjectURL(blob);
      setPreview(url);
      // Try native share
      await shareRoutineCard(blob, displayName);
    } catch (err) {
      console.error("Share failed:", err);
    } finally {
      setSharing(false);
    }
  }

  return (
    <div>
      {preview && (
        <div className="mb-3 overflow-hidden rounded-xl border border-glow-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Your routine card" className="w-full" />
        </div>
      )}
      <Button onClick={handleShare} disabled={sharing} className="w-full">
        {sharing ? "Generating..." : preview ? "Share Again" : "Create Shareable Card"}
      </Button>
    </div>
  );
}
