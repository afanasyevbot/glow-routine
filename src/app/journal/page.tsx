"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useJournal } from "@/hooks/useJournal";
import { SelfieCamera } from "@/components/SelfieCamera";
import { PhotoTimeline } from "@/components/PhotoTimeline";
import { EmptyState } from "@/components/ui/EmptyState";
import { Camera } from "lucide-react";
import { AffirmationCard } from "@/components/AffirmationCard";
import { SkeletonCard } from "@/components/ui/SkeletonCard";

export default function JournalPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, [supabase]);

  const { entries, uploadSelfie, removeEntry, updateNote, uploading, loading, error } = useJournal(userId);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-glow-border bg-white/70 px-5 pb-3 pt-[env(safe-area-inset-top,14px)] backdrop-blur">
        <div className="font-display text-[26px] font-semibold tracking-[-0.01em] text-glow-text">Selfie Journal</div>
        <div className="text-xs text-glow-muted mt-0.5">Track your skin progress over time</div>
      </div>

      <div className="shrink-0 px-3.5 pt-3">
        <AffirmationCard />
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pt-3 scrollbar-none">
        <SelfieCamera onCapture={(file) => uploadSelfie(file)} uploading={uploading} />

        {error && (
          <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</div>
        )}

        <div className="mt-4">
          {loading ? (
            <div className="grid grid-cols-3 gap-1.5">
              <SkeletonCard /><SkeletonCard /><SkeletonCard />
            </div>
          ) : entries.length === 0 ? (
            <EmptyState
              icon={Camera}
              message="Take your first selfie to start tracking your glow"
            />
          ) : (
            <PhotoTimeline entries={entries} onDelete={removeEntry} onUpdateNote={updateNote} />
          )}
        </div>

        <div className="h-6" />
      </div>
    </div>
  );
}
