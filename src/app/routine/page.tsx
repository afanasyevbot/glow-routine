"use client";
import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useRoutine } from "@/hooks/useRoutine";
import { useCheckIns } from "@/hooks/useCheckIns";
import { useSwipe } from "@/hooks/useSwipe";
import { RoutineTabBar } from "@/components/RoutineTabBar";
import { ChecklistItem } from "@/components/ChecklistItem";
import { AddItemModal } from "@/components/AddItemModal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Sparkles } from "lucide-react";
import { FullScreenSparkle } from "@/components/ui/SparkleEffect";
import { AffirmationCard } from "@/components/AffirmationCard";
import { TABS, type Tab, TAB_KEYS } from "@/lib/constants";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { RoutineItem } from "@/lib/db/routines";
import { isEveryOtherDayActive, isWeeklyActive, todayKey } from "@/lib/date";
import { getReplenishInfo, updateReplenishmentDetails } from "@/lib/db/replenishment";

function isValidTab(value: string | null): value is Tab {
  return value !== null && (TAB_KEYS as readonly string[]).includes(value);
}

const DragHandle = (props: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    {...props}
    className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center text-[#c4b4c4] active:cursor-grabbing touch-none"
    aria-label="Drag to reorder"
  >
    <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
      <circle cx="3" cy="2" r="1.5" />
      <circle cx="9" cy="2" r="1.5" />
      <circle cx="3" cy="8" r="1.5" />
      <circle cx="9" cy="8" r="1.5" />
      <circle cx="3" cy="14" r="1.5" />
      <circle cx="9" cy="14" r="1.5" />
    </svg>
  </div>
);

function SortableChecklistItem({
  item, idx, isCompleted, eodActive, weeklyActive, onToggle, onEdit, onDelete,
}: {
  item: RoutineItem;
  idx: number;
  isCompleted: boolean;
  eodActive: boolean;
  weeklyActive: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    position: "relative",
  };
  const isRestDay =
    (item.frequency === "every_other_day" && !eodActive) ||
    (item.frequency === "weekly" && !weeklyActive);
  const restDayLabel = item.frequency === "weekly" ? "Skip today · once a week" : "Skip today · every other day";
  const replenish = item.started_at ? getReplenishInfo(item) : undefined;

  return (
    <div ref={setNodeRef} style={style} className={isDragging ? "opacity-60" : ""}>
      <ChecklistItem
        stepNum={idx + 1}
        name={item.name}
        category={item.category}
        dose={item.dose}
        note={item.note}
        completed={isCompleted}
        restDay={isRestDay}
        restDayLabel={restDayLabel}
        replenish={replenish}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
        dragHandle={<DragHandle {...attributes} {...listeners} />}
      />
    </div>
  );
}

function autoSelectTab(): Tab {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return "am";
  if (h >= 11 && h < 14) return "supp-am";
  if (h >= 14 && h < 19) return "supp-pm";
  return "pm";
}

function RoutinePageInner() {
  const searchParams = useSearchParams();
  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const raw = searchParams.get("tab");
    return isValidTab(raw) ? raw : autoSelectTab();
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RoutineItem | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const supabase = createClient();

  const dismissBanner = useCallback(() => {
    if (!userId || !bannerMessage) return;
    try {
      localStorage.setItem(`_bannerDismissed_${userId}`, bannerMessage);
    } catch {
      // localStorage unavailable (private mode); just hide in-memory
    }
    setBannerMessage(null);
  }, [userId, bannerMessage]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      const user = data.user;
      if (!user) return;
      setUserId(user.id);
      supabase
        .from("profiles")
        .select("banner_message")
        .eq("id", user.id)
        .single()
        .then(({ data: profile }: { data: { banner_message: string | null } | null }) => {
          if (!profile?.banner_message) return;
          // Hide if the user previously dismissed THIS exact message.
          // If admin updates the message, the new text won't match and it shows again.
          let dismissed: string | null = null;
          try { dismissed = localStorage.getItem(`_bannerDismissed_${user.id}`); } catch {}
          if (dismissed !== profile.banner_message) setBannerMessage(profile.banner_message);
        });
    });
  }, [supabase]);

  const { items, itemsByTab, addItem, editItem, removeItem, reorder, error, refetch, loading: routineLoading } = useRoutine(userId);
  const { isCompleted, toggle, tabProgress } = useCheckIns(userId, items);

  const tabItems = itemsByTab(activeTab);
  const eodActive = isEveryOtherDayActive();
  const weeklyActive = isWeeklyActive();
  const progress = tabProgress(tabItems);

  // Full-screen sparkle when tab reaches 100%
  const [celebrate, setCelebrate] = useState(false);
  const prevPctRef = useRef<number>(progress.pct);

  useEffect(() => {
    if (progress.total > 0 && progress.pct === 100 && prevPctRef.current > 0 && prevPctRef.current < 100) {
      const celebrationKey = `_celebrated_${activeTab}_${todayKey()}`;
      if (!sessionStorage.getItem(celebrationKey)) {
        sessionStorage.setItem(celebrationKey, "1");
        setCelebrate(true);
      }
    }
    prevPctRef.current = progress.pct;
  }, [progress.pct, progress.total, activeTab]);

  const clearCelebrate = useCallback(() => setCelebrate(false), []);

  // Build set of completed tabs for the tab bar
  const completedTabs = new Set<Tab>(
    TAB_KEYS.filter((tab) => {
      const prog = tabProgress(itemsByTab(tab));
      return prog.total > 0 && prog.pct === 100;
    })
  );

  const swipeLeft = useCallback(() => {
    const idx = TAB_KEYS.indexOf(activeTab);
    if (idx < TAB_KEYS.length - 1) setActiveTab(TAB_KEYS[idx + 1]);
  }, [activeTab]);

  const swipeRight = useCallback(() => {
    const idx = TAB_KEYS.indexOf(activeTab);
    if (idx > 0) setActiveTab(TAB_KEYS[idx - 1]);
  }, [activeTab]);

  const swipeHandlers = useSwipe(swipeLeft, swipeRight);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = tabItems.map((i) => i.id);
    const newOrder = arrayMove(ids, ids.indexOf(active.id as string), ids.indexOf(over.id as string));
    reorder(activeTab, newOrder);
  }, [tabItems, reorder, activeTab]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-glow-border bg-white/70 px-5 pb-3 pt-[env(safe-area-inset-top,14px)] backdrop-blur">
        <div className="font-display text-[26px] font-semibold tracking-[-0.01em] text-glow-text">Routine</div>
        <div className="text-xs text-glow-muted mt-0.5">Your daily steps</div>
      </div>
      <RoutineTabBar activeTab={activeTab} onTabChange={setActiveTab} completedTabs={completedTabs} />

      {bannerMessage && (
        <div className="shrink-0 mx-3.5 mt-3 rounded-2xl bg-gradient-to-r from-pink-100 to-rose-100 border border-pink-200 px-4 py-3 shadow-sm flex items-center gap-2">
          <p className="flex-1 text-sm font-semibold text-rose-600 tracking-wide text-center">{bannerMessage}</p>
          <button
            onClick={dismissBanner}
            aria-label="Dismiss banner"
            className="shrink-0 h-7 w-7 flex items-center justify-center rounded-full text-rose-500 active:bg-rose-200/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}
      <div className="shrink-0 px-3.5 pt-3">
        <AffirmationCard />
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pt-3 scrollbar-none" {...swipeHandlers}>
        <ProgressBar
          value={progress.pct}
          label={TABS[activeTab].label}
          count={`${progress.done} of ${progress.total} done`}
        />

        {error && (
          <button
            onClick={refetch}
            className="mt-2 w-full rounded-xl border border-red-200 bg-red-50 p-3 text-center active:opacity-80"
          >
            <div className="text-sm text-red-600">{error}</div>
          </button>
        )}

        {progress.pct === 100 && progress.total > 0 && (
          <div className="mt-2 rounded-xl border border-[#a8d4a8] bg-glow-success p-3 text-center">
            <div className="text-sm font-semibold text-glow-success-text">✓ All done!</div>
            <div className="text-xs text-[#4a8a4a] mt-1">{TABS[activeTab].doneMsg}</div>
          </div>
        )}

        <div className="mt-3">
          {routineLoading ? (
            <>
              <div className="mb-3 h-2 rounded-full bg-[#f0eaf5] animate-pulse w-full" />
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="mb-2 rounded-card border border-glow-border bg-white p-4 flex items-center gap-3 animate-pulse">
                  <div className="w-11 h-11 rounded-full bg-[#f0eaf5] shrink-0" />
                  <div className="flex-1">
                    <div className="h-3 bg-[#f0eaf5] rounded w-3/4 mb-2" />
                    <div className="h-2.5 bg-[#f0eaf5] rounded w-1/2" />
                  </div>
                </div>
              ))}
            </>
          ) : tabItems.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              message={`Nothing in your ${TABS[activeTab]?.label ?? activeTab} routine yet`}
              actionLabel="Add first item"
              onAction={() => setModalOpen(true)}
            />
          ) : (
            <>
              <div className="flex items-center gap-2 mb-2 mx-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-glow-muted">Step by step</span>
                <div className="flex-1 h-px bg-glow-border" />
              </div>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={tabItems.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                  {tabItems.map((item, idx) => (
                    <SortableChecklistItem
                      key={item.id}
                      item={item}
                      idx={idx}
                      isCompleted={isCompleted(item.id)}
                      eodActive={eodActive}
                      weeklyActive={weeklyActive}
                      onToggle={() => toggle(item.id)}
                      onEdit={() => { setEditingItem(item); setModalOpen(true); }}
                      onDelete={() => removeItem(item.id)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            </>
          )}
        </div>

        <div className="h-24" />
      </div>

      {/* FAB */}
      <button
        onClick={() => { setEditingItem(null); setModalOpen(true); }}
        className="fixed bottom-24 right-4 z-30 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-glow-gradient text-[26px] text-white shadow-glow active:scale-95 active:opacity-80"
        aria-label="Add item"
      >
        +
      </button>

      <AddItemModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingItem(null); }}
        onSave={async (input) => {
          if (editingItem) {
            await editItem(editingItem.id, input);
            await updateReplenishmentDetails(supabase, editingItem.id, {
              started_at: input.started_at,
              estimated_days: input.estimated_days,
            });
            refetch();
          } else {
            await addItem(input);
          }
        }}
        defaultTab={activeTab}
        editItem={editingItem}
      />

      <FullScreenSparkle active={celebrate} onDone={clearCelebrate} />
    </div>
  );
}

export default function RoutinePage() {
  return (
    <Suspense fallback={<div className="flex flex-1 items-center justify-center"><div className="text-glow-muted text-sm">Loading...</div></div>}>
      <RoutinePageInner />
    </Suspense>
  );
}
