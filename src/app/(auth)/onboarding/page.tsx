"use client";
export const dynamic = "force-dynamic";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { AddItemModal } from "@/components/AddItemModal";
import { CategoryIcon } from "@/components/CategoryIcon";
import { createClient } from "@/lib/supabase/client";
import { useRoutine } from "@/hooks/useRoutine";
import { CATEGORIES, TABS, type Tab } from "@/lib/constants";
import { Sparkles, Camera, Flame, type LucideIcon } from "lucide-react";

const SLIDES: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Sparkles, title: "Track your glow", body: "Build your personalized AM & PM skincare and supplement routine." },
  { icon: Camera, title: "See your progress", body: "Take daily selfies and watch your skin transform over time." },
  { icon: Flame, title: "Stay consistent", body: "Track streaks, earn perfect days, and build lasting habits." },
];

export default function OnboardingPage() {
  const [step, setStep] = useState<"slides" | "builder">("slides");
  const [slideIdx, setSlideIdx] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("am");
  const router = useRouter();
  const supabase = createClient();
  const { items, itemsByTab, addItem } = useRoutine(userId);

  useEffect(() => {
    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (data.user) setUserId(data.user.id);
    }
    loadUser();
  }, [supabase]);

  const finishOnboarding = async () => {
    if (userId) {
      await supabase.from("profiles").update({ onboarding_complete: true }).eq("id", userId);
    }
    router.push("/");
  };

  if (step === "slides") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        {(() => {
          const Icon = SLIDES[slideIdx].icon;
          return (
            <div key={slideIdx} className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-glow-gradient-soft shadow-soft ring-1 ring-glow-border animate-float-in">
              <Icon size={44} strokeWidth={1.5} className="text-glow-primary" aria-hidden />
            </div>
          );
        })()}
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.01em] text-glow-text mb-2.5">{SLIDES[slideIdx].title}</h1>
        <p className="text-[15px] text-gray-500 leading-relaxed mb-8 max-w-xs">{SLIDES[slideIdx].body}</p>

        <div className="flex gap-2 mb-8">
          {SLIDES.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full ${i === slideIdx ? "bg-glow-primary" : "bg-[#e0c8e0]"}`} />
          ))}
        </div>

        {slideIdx < SLIDES.length - 1 ? (
          <Button onClick={() => setSlideIdx(slideIdx + 1)}>Next</Button>
        ) : (
          <Button onClick={() => setStep("builder")}>Build your routine</Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="px-5 pt-4 pb-3">
        <h1 className="font-display text-[22px] font-semibold tracking-[-0.01em] text-glow-text">Build your routine</h1>
        <p className="text-sm text-glow-muted mt-1">Add your skincare products and supplements</p>
      </div>

      <div className="flex gap-1 px-5 mb-4 overflow-x-auto scrollbar-none">
        {(Object.entries(TABS) as [Tab, typeof TABS[Tab]][]).map(([key, val]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              activeTab === key ? "bg-glow-primary text-white" : "bg-[#f5f0f5] text-glow-muted"
            }`}
          >
            {val.icon} {val.label} ({itemsByTab(key).length})
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-5 scrollbar-none">
        {itemsByTab(activeTab).map((item, idx) => (
          <div key={item.id} className="flex items-center gap-3 rounded-card border border-glow-border/70 bg-white shadow-soft p-3 mb-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-glow-primary-bg text-[10px] font-bold text-glow-primary">
              {idx + 1}
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-white/50 to-transparent ring-1 ring-black/[0.03] ${CATEGORIES[item.category as keyof typeof CATEGORIES]?.bg || "bg-cat-other"}`}>
              <CategoryIcon category={item.category} size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-glow-text truncate">{item.name}</div>
              {item.dose && <div className="text-xs text-glow-muted truncate">{item.dose}</div>}
            </div>
          </div>
        ))}

        <button
          onClick={() => setModalOpen(true)}
          className="w-full rounded-card border-2 border-dashed border-[#e0c8e0] py-4 text-sm font-medium text-glow-primary active:opacity-75"
        >
          + Add {TABS[activeTab].label.toLowerCase()} item
        </button>
      </div>

      <div className="px-5 py-4 space-y-2">
        <Button className="w-full" onClick={finishOnboarding}>
          {items.length > 0 ? "Start tracking" : "I'll add items later"}
        </Button>
      </div>

      <AddItemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={async (item) => { await addItem(item); }}
        defaultTab={activeTab}
      />
    </div>
  );
}
