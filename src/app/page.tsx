"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useRoutine } from "@/hooks/useRoutine";
import { useCheckIns } from "@/hooks/useCheckIns";
import { useStreaks } from "@/hooks/useStreaks";
import { SummaryCard } from "@/components/SummaryCard";
import { AffirmationCard } from "@/components/AffirmationCard";
import { WeekDots } from "@/components/WeekDots";
import { Card } from "@/components/ui/Card";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { Flame } from "lucide-react";
import { FacePickingCountdown } from "@/components/FacePickingCountdown";
import { TAB_KEYS, type Tab } from "@/lib/constants";
import { todayKey } from "@/lib/date";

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
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (data.user) {
        setUserId(data.user.id);
      }
    });
  }, [supabase]);

  const { items, itemsByTab, loading: routineLoading, error: routineError, refetch: refetchRoutine } = useRoutine(userId);
  const { streak, getWeekData, loading: streaksLoading, refetch: refetchStreaks } = useStreaks(userId);
  const { tabProgress, loading: checkInsLoading } = useCheckIns(userId, items, refetchStreaks);

  const loading = routineLoading || checkInsLoading || streaksLoading;

  // On first open each day, jump straight to the next incomplete tab.
  // Uses a date-keyed sessionStorage flag so navigating back to home
  // later in the day doesn't trigger the redirect again.
  useEffect(() => {
    if (loading || !userId) return;
    // Wait until routine items have actually loaded to avoid a race where
    // `items` is still empty and we skip the redirect on first render.
    if (items.length === 0) return;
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
  }, [loading, userId, items, itemsByTab, tabProgress, router]);
  const weekData = getWeekData();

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
      <div className="shrink-0 border-b border-glow-border bg-white/70 px-5 pb-4 pt-[env(safe-area-inset-top,14px)] text-center backdrop-blur">
        <div className="text-[11px] font-medium text-glow-muted tracking-wide">{getGreeting()}</div>
        <div className="text-gradient font-display italic text-[27px] font-semibold tracking-[-0.01em] leading-none mt-1">Glow Routine</div>
        <div className="text-[11px] text-glow-muted mt-1">{formatDate()}</div>
      </div>

      <div className="shrink-0 px-3.5 py-3">
        <AffirmationCard />
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-3.5 scrollbar-none">
        <div className="h-3" />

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
            <Card className="mb-3 animate-float-in">
              <div className="flex items-center justify-between mb-2.5">
                <div>
                  <div className="text-[13px] font-medium text-glow-text">Today&apos;s overview</div>
                  <button
                    onClick={() => router.push("/history")}
                    className="text-[11px] text-glow-primary font-medium mt-0.5 touch-manipulation"
                  >
                    View history →
                  </button>
                </div>
                <div className="text-right">
                  <div className="flex items-center justify-end gap-1 font-display text-[28px] font-semibold leading-none tabular-nums"><span className="text-gradient">{streak}</span><Flame size={22} className="fill-glow-accent/30 text-glow-primary" /></div>
                  <div className="text-[11px] text-glow-muted mt-0.5">day streak</div>
                </div>
              </div>
              <WeekDots days={weekData} />
            </Card>

            <FacePickingCountdown userId={userId} />

            {/* Summary grid */}
            <div className="grid grid-cols-2 gap-2 mb-3 animate-float-in [animation-delay:80ms]">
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
              <div className="animate-float-in rounded-card border border-[#a8d4a8] bg-glow-success p-3 text-center mb-3 shadow-soft">
                <div className="text-sm font-semibold text-glow-success-text">✓ Perfect day! 🎉</div>
                <div className="text-xs text-[#4a8a4a] mt-1">You completed every routine today. You are glowing! 💜</div>
              </div>
            )}

          </>
        )}

        <div className="h-6" />
      </div>
    </div>
  );
}
