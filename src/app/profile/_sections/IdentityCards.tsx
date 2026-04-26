"use client";
import { Card } from "@/components/ui/Card";
import { SKIN_TYPES, SKIN_CONCERNS } from "@/lib/constants";
import type { Profile } from "@/lib/db/profiles";

type Updater = (updates: Partial<Profile>) => void;

export function DisplayNameCard({ profile, update }: { profile: Profile | null; update: Updater }) {
  return (
    <Card className="mb-3">
      <div className="text-[13px] font-medium text-glow-text mb-2">Display Name</div>
      <input
        type="text"
        defaultValue={profile?.display_name || ""}
        onBlur={(e) => {
          const val = e.target.value.trim();
          if (val && val !== profile?.display_name) update({ display_name: val });
        }}
        className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-2.5 text-sm text-glow-text outline-none focus:border-glow-primary"
        maxLength={40}
      />
    </Card>
  );
}

export function SkinTypeCard({ profile, update }: { profile: Profile | null; update: Updater }) {
  return (
    <Card className="mb-3">
      <div className="text-[13px] font-medium text-glow-text mb-2">Skin Type</div>
      <div className="flex flex-wrap gap-1.5">
        {SKIN_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => update({ skin_type: type })}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              profile?.skin_type === type
                ? "bg-glow-primary text-white"
                : "bg-[#f5f0f5] text-glow-muted"
            }`}
          >
            {type}
          </button>
        ))}
      </div>
    </Card>
  );
}

export function SkinConcernsCard({ profile, update }: { profile: Profile | null; update: Updater }) {
  return (
    <Card className="mb-3">
      <div className="text-[13px] font-medium text-glow-text mb-2">Skin Concerns</div>
      <div className="flex flex-wrap gap-1.5">
        {SKIN_CONCERNS.map((concern) => {
          const active = profile?.skin_concerns?.includes(concern);
          return (
            <button
              key={concern}
              onClick={() => {
                const current = profile?.skin_concerns || [];
                const updated = active
                  ? current.filter((c) => c !== concern)
                  : [...current, concern];
                update({ skin_concerns: updated });
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                active ? "bg-glow-primary text-white" : "bg-[#f5f0f5] text-glow-muted"
              }`}
            >
              {concern}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
