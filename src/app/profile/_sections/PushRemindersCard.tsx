"use client";
import { Card } from "@/components/ui/Card";
import { detectBrowserTimezone } from "@/lib/timezone";
import type { Profile } from "@/lib/db/profiles";

type PushHook = {
  supported: boolean;
  enabled: boolean;
  loading: boolean;
  toggle: () => void;
};

type Updater = (updates: Partial<Profile>) => void;

export function PushRemindersCard({
  profile,
  push,
  update,
}: {
  profile: Profile | null;
  push: PushHook;
  update: Updater;
}) {
  if (!push.supported) return null;

  // Always include the freshly-detected timezone with a reminder-time change
  // so a user editing their AM/PM time also corrects a stale tz on the row.
  const withTz = (extra: Partial<Profile>): Partial<Profile> => {
    const tz = detectBrowserTimezone();
    return tz ? { ...extra, timezone: tz } : extra;
  };

  return (
    <Card className="mb-3">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[13px] font-medium text-glow-text">Push Reminders</div>
          <div className="text-xs text-glow-muted mt-0.5">Get notified to do your routine</div>
        </div>
        <button
          onClick={push.toggle}
          disabled={push.loading}
          className={`relative w-12 h-7 rounded-full transition-colors ${
            push.enabled ? "bg-glow-primary" : "bg-gray-300"
          }`}
        >
          <div className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            push.enabled ? "left-6" : "left-1"
          }`} />
        </button>
      </div>

      {push.enabled && (
        <div className="border-t border-[#f0eaf5] pt-3 space-y-3">
          <ReminderRow
            label="Morning reminder"
            enabled={profile?.reminder_am_enabled ?? false}
            time={profile?.reminder_am_time || "08:00"}
            onToggle={(v) => update(withTz({ reminder_am_enabled: v, reminder_am_time: profile?.reminder_am_time || "08:00" }))}
            onTimeChange={(value) => {
              if (value !== profile?.reminder_am_time) {
                update(withTz({ reminder_am_time: value }));
              }
            }}
          />
          <ReminderRow
            label="Evening reminder"
            enabled={profile?.reminder_pm_enabled ?? false}
            time={profile?.reminder_pm_time || "20:00"}
            onToggle={(v) => update(withTz({ reminder_pm_enabled: v, reminder_pm_time: profile?.reminder_pm_time || "20:00" }))}
            onTimeChange={(value) => {
              if (value !== profile?.reminder_pm_time) {
                update(withTz({ reminder_pm_time: value }));
              }
            }}
          />
          <div className="text-[11px] text-glow-muted">Times are in your local timezone</div>
        </div>
      )}
    </Card>
  );
}

function ReminderRow({
  label,
  enabled,
  time,
  onToggle,
  onTimeChange,
}: {
  label: string;
  enabled: boolean;
  time: string;
  onToggle: (v: boolean) => void;
  onTimeChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
          className="h-4 w-4 accent-glow-primary"
        />
        <span className="text-sm text-glow-text">{label}</span>
      </label>
      <input
        type="time"
        defaultValue={time}
        onBlur={(e) => { if (e.target.value) onTimeChange(e.target.value); }}
        disabled={!enabled}
        className="rounded-lg border border-[#e0d6e8] px-2 py-1 text-sm text-glow-text disabled:opacity-40 focus:outline-none focus:border-glow-primary"
      />
    </div>
  );
}
