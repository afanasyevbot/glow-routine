"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useStreaks } from "@/hooks/useStreaks";
import { useNotes } from "@/hooks/useNotes";
import { Card } from "@/components/ui/Card";
import { WeekDots } from "@/components/WeekDots";
import { StreakGrid } from "@/components/StreakGrid";
import { AffirmationCard } from "@/components/AffirmationCard";
import { BadgeGrid } from "@/components/BadgeGrid";
import { WeeklyReport } from "@/components/WeeklyReport";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { Flame } from "lucide-react";
import { SkincareNotes } from "@/components/SkincareNotes";
import { computeBadges } from "@/lib/badges";
import { computeWeeklyReport } from "@/lib/weekly-report";

export default function StreaksPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const supabaseRef = useRef(createClient());

  useEffect(() => {
    supabaseRef.current.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

  const { streak, summaries, totalPerfectDays, getWeekData, loading } = useStreaks(userId);
  const { notes, loading: notesLoading, add: addNote, remove: deleteNote } = useNotes(userId);
  const weekData = getWeekData();
  const badges = computeBadges(streak, totalPerfectDays, summaries);
  const weeklyReport = computeWeeklyReport(summaries, streak);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-glow-border bg-white/70 px-5 pb-3 pt-[env(safe-area-inset-top,14px)] backdrop-blur">
        <div className="font-display text-[26px] font-semibold tracking-[-0.01em] text-glow-text">Streaks</div>
        <div className="text-xs text-glow-muted mt-0.5">Your consistency journey</div>
      </div>

      <div className="shrink-0 px-3.5 pt-3">
        <AffirmationCard />
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pt-3 scrollbar-none">
        {loading ? (
          <>
            <SkeletonCard />
            <div className="h-3" />
            <SkeletonCard />
          </>
        ) : (
          <>
            {/* Weekly report (Sundays only) */}
            {weeklyReport && <WeeklyReport report={weeklyReport} />}

            {/* Streak card */}
            <Card className="mb-3 animate-float-in">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-[13px] font-medium text-glow-text"><Flame size={15} className="fill-glow-accent/30 text-glow-primary" /> Current streak</div>
                <div className="text-right">
                  <div className="font-display text-[24px] font-semibold text-gradient tabular-nums">{streak} day{streak !== 1 ? "s" : ""}</div>
                  <div className="text-[11px] text-glow-muted">Active days</div>
                </div>
              </div>
              <WeekDots days={weekData} />
            </Card>

            {/* Summary */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <Card>
                <div className="text-[11px] text-glow-muted">Today&apos;s progress</div>
                <div className="text-xl font-bold text-gradient">
                  {weekData.find((d) => d.isToday)?.pct ?? 0}%
                </div>
                <div className="text-[11px] text-glow-muted">Across all routines</div>
              </Card>
              <Card>
                <div className="text-[11px] text-glow-muted">Perfect days total</div>
                <div className="text-xl font-bold text-gradient">{totalPerfectDays}</div>
                <div className="text-[11px] text-glow-muted">100% completion</div>
              </Card>
            </div>

            {/* Monthly grid */}
            <Card className="mb-3">
              <div className="text-[13px] font-medium text-glow-text mb-3">Last 30 days</div>
              <StreakGrid summaries={summaries} />
            </Card>

            {/* Badges */}
            <div className="mb-3">
              <BadgeGrid badges={badges} />
            </div>

            {/* Recent history */}
            {summaries.length > 0 && (
              <>
                <div className="flex items-center gap-2 mb-2 mx-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-glow-muted">Recent history</span>
                  <div className="flex-1 h-px bg-glow-border" />
                </div>
                {summaries.slice(0, 14).map((s) => (
                  <div key={s.date} className="flex items-center justify-between rounded-card border border-glow-border/70 bg-white shadow-soft p-3 mb-2">
                    <div className="text-[13px] font-medium text-glow-text">
                      {new Date(s.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </div>
                    <div className="flex-1 mx-3 h-[5px] overflow-hidden rounded-full bg-glow-primary-bg">
                      <div className="h-full rounded-full bg-glow-gradient" style={{ width: `${s.completion_pct}%` }} />
                    </div>
                    <div className="text-[13px] font-semibold text-glow-primary">{s.completion_pct}%</div>
                  </div>
                ))}
              </>
            )}

            {/* Skincare notes */}
            <SkincareNotes
              notes={notes}
              loading={notesLoading}
              onAdd={addNote}
              onDelete={deleteNote}
            />
          </>
        )}

        <div className="h-6" />
      </div>
    </div>
  );
}
