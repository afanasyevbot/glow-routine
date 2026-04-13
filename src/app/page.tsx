"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useRoutine } from "@/hooks/useRoutine";
import { useCheckIns } from "@/hooks/useCheckIns";
import { useStreaks } from "@/hooks/useStreaks";
import { SummaryCard } from "@/components/SummaryCard";
import { ReplenishAlert } from "@/components/ReplenishAlert";
import { AffirmationCard } from "@/components/AffirmationCard";
import { WeekDots } from "@/components/WeekDots";
import { StreakGrid } from "@/components/StreakGrid";
import { BadgeGrid } from "@/components/BadgeGrid";
import { WeeklyReport } from "@/components/WeeklyReport";
import { Card } from "@/components/ui/Card";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { TAB_KEYS, type Tab } from "@/lib/constants";
import { todayKey } from "@/lib/date";
import { computeBadges } from "@/lib/badges";
import { computeWeeklyReport } from "@/lib/weekly-report";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning ☀️";
  if (h < 17) return "Good afternoon 🌤️";
  return "Good evening 🌙";
}

function formatDate() {
  return new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export default function HomePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (data.user) {
        setUserId(data.user.id);
        setUserEmail(data.user.email ?? null);
      }
    });
  }, [supabase]);

  const { items, itemsByTab, loading: routineLoading, error: routineError, refetch: refetchRoutine } = useRoutine(userId);
  const { streak, summaries, totalPerfectDays, getWeekData, loading: streaksLoading, refetch: refetchStreaks } = useStreaks(userId);
  const { tabProgress, loading: checkInsLoading } = useCheckIns(userId, items, refetchStreaks);

  const loading = routineLoading || checkInsLoading || streaksLoading;

  // On first open each day, jump straight to the next incomplete tab.
  // Uses a date-keyed sessionStorage flag so navigating back to home
  // later in the day doesn't trigger the redirect again.
  useEffect(() => {
    if (loading || !userId) return;
    const key = `_autoNav_${todayKey()}`;
    if (sessionStorage.getItem(key)) return;

    const nextTab = TAB_KEYS.find((t) => {
      const { total, pct } = tabProgress(itemsByTab(t));
      return total > 0 && pct < 100;
    });

    if (nextTab) {
      sessionStorage.setItem(key, "1");
      router.replace(`/routine?tab=${nextTab}`);
    }
  }, [loading, userId]); // eslint-disable-line react-hooks/exhaustive-deps
  const weekData = getWeekData();
  const badges = computeBadges(streak, totalPerfectDays, summaries);
  const weeklyReport = computeWeeklyReport(summaries, streak);

  const overallPct = (() => {
    let t = 0, d = 0;
    TAB_KEYS.forEach((tab) => {
      const prog = tabProgress(itemsByTab(tab));
      t += prog.total;
      d += prog.done;
    });
    return t > 0 ? Math.round((d / t) * 100) : 0;
  })();

  // Auto-select first incomplete tab when navigating to routine
  function navigateToRoutine(tab?: Tab) {
    if (tab) {
      router.push(`/routine?tab=${tab}`);
      return;
    }
    // Find first incomplete tab
    const firstIncomplete = TAB_KEYS.find((t) => {
      const prog = tabProgress(itemsByTab(t));
      return prog.total > 0 && prog.pct < 100;
    });
    router.push(`/routine${firstIncomplete ? `?tab=${firstIncomplete}` : ""}`);
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Nav */}
      <div className="shrink-0 border-b border-glow-border-strong bg-white px-5 pb-4 pt-[env(safe-area-inset-top,14px)] text-center">
        <div className="text-[11px] font-medium text-glow-muted tracking-wide">{getGreeting()}</div>
        <div className="text-[22px] font-bold tracking-[0.18em] text-glow-text mt-0.5">GLOW ROUTINE</div>
        <div className="text-[11px] text-glow-muted mt-1">{formatDate()}</div>
      </div>

      <div className="shrink-0 px-3.5 pt-3">
        <AffirmationCard />
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-3.5 scrollbar-none">
        <div className="h-3" />

        {userEmail?.toLowerCase().includes("niccum8@gmail.com") && (
          <div className="mb-3 rounded-2xl bg-gradient-to-r from-[#f5eef8] to-[#fbeaf0] border border-[#e0c8e0] p-4 text-center">
            <div className="text-lg font-semibold text-glow-primary tracking-wide">Matthew Loves you!</div>
          </div>
        )}

        {routineError && (
          <button
            onClick={refetchRoutine}
            className="mb-3 w-full rounded-xl border border-red-200 bg-red-50 p-3 text-center active:opacity-80"
          >
            <div className="text-sm text-red-600">{routineError}</div>
          </button>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-2">
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </div>
        ) : (
          <>
            {/* Streak card */}
            <Card className="mb-3">
              <div className="flex items-center justify-between mb-2.5">
                <div className="text-[13px] font-medium text-glow-text">Today&apos;s overview</div>
                <div className="text-right">
                  <div className="text-[22px] font-bold text-glow-primary">{streak}🔥</div>
                  <div className="text-[11px] text-glow-muted">day streak</div>
                </div>
              </div>
              <WeekDots days={weekData} />
            </Card>

            <ReplenishAlert items={items} />

            {/* Summary grid */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              {TAB_KEYS.map((tab) => {
                const tabItems = itemsByTab(tab);
                const prog = tabProgress(tabItems);
                return (
                  <SummaryCard
                    key={tab}
                    tab={tab}
                    done={prog.done}
                    total={prog.total}
                    pct={prog.pct}
                    onClick={() => navigateToRoutine(tab)}
                  />
                );
              })}
            </div>

            {/* Perfect day banner */}
            {overallPct === 100 && (
              <div className="rounded-xl border border-[#a8d4a8] bg-glow-success p-3 text-center mb-3">
                <div className="text-sm font-semibold text-glow-success-text">✓ Perfect day! 🎉</div>
                <div className="text-xs text-[#4a8a4a] mt-1">You completed every routine today. You are glowing! 💜</div>
              </div>
            )}

            {/* Weekly report (Sundays only) */}
            {weeklyReport && <WeeklyReport report={weeklyReport} />}

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <Card>
                <div className="text-[11px] text-glow-muted">Today&apos;s progress</div>
                <div className="text-lg font-semibold text-glow-primary">{overallPct}%</div>
                <div className="text-[11px] text-glow-muted">Across all routines</div>
              </Card>
              <Card>
                <div className="text-[11px] text-glow-muted">Perfect days total</div>
                <div className="text-lg font-semibold text-glow-primary">{totalPerfectDays}</div>
                <div className="text-[11px] text-glow-muted">100% completion days</div>
              </Card>
            </div>

            {/* 30-day grid */}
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
                  <div key={s.date} className="flex items-center justify-between rounded-card border border-glow-border bg-white p-3 mb-2">
                    <div className="text-[13px] font-medium text-glow-text">
                      {new Date(s.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </div>
                    <div className="flex-1 mx-3 h-[5px] overflow-hidden rounded bg-[#f0e6f5]">
                      <div className="h-full rounded bg-glow-primary" style={{ width: `${s.completion_pct}%` }} />
                    </div>
                    <div className="text-[13px] font-semibold text-glow-primary">{s.completion_pct}%</div>
                  </div>
                ))}
              </>
            )}
          </>
        )}

        <div className="h-6" />
      </div>
    </div>
  );
}
