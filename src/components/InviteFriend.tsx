"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

const APP_URL = "https://glow-routine-seven.vercel.app";

export function InviteFriend({ displayName }: { displayName: string }) {
  const [copied, setCopied] = useState(false);

  const message = `${displayName} wants you to join GLOW Routine! Track your skincare routine, build streaks, and glow together.`;
  const shareUrl = `${APP_URL}/signup`;

  async function handleInvite() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join GLOW Routine",
          text: message,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled — fall through to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${message}\n${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard failed silently
    }
  }

  return (
    <Button onClick={handleInvite} variant="secondary" className="w-full">
      {copied ? "Link Copied!" : "Invite a Friend"}
    </Button>
  );
}
