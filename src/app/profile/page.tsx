"use client";
import { useState, useEffect } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { useRoutine } from "@/hooks/useRoutine";
import { useStreaks } from "@/hooks/useStreaks";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { AffirmationCard } from "@/components/AffirmationCard";
import { ShareCard } from "@/components/ShareCard";
import { InviteFriend } from "@/components/InviteFriend";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { SKIN_TYPES, SKIN_CONCERNS } from "@/lib/constants";

export default function ProfilePage() {
  const { profile, userId, update, loading } = useProfile();
  const { signOut } = useAuth();
  const { items } = useRoutine(userId);
  const { streak } = useStreaks(userId);
  const push = usePushNotifications();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Auto-detect and save timezone so push notifications fire at the correct local time
  useEffect(() => {
    // Re-detect if timezone is missing OR still set to the default 'UTC'
    // (all profiles get 'UTC' as DB default — we want the real browser timezone)
    if (profile && (!profile.timezone || profile.timezone === 'UTC')) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && tz !== 'UTC') update({ timezone: tz });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      if (res.ok) {
        window.location.href = "/login";
      }
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="shrink-0 border-b border-glow-border-strong bg-white px-5 pb-3 pt-[env(safe-area-inset-top,14px)]">
          <div className="text-[25px] font-bold text-glow-text">Profile</div>
        </div>
        <div className="shrink-0 px-3.5 pt-3"><AffirmationCard /></div>
        <div className="p-3.5"><SkeletonCard /><div className="h-3" /><SkeletonCard /></div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-glow-border-strong bg-white px-5 pb-3 pt-[env(safe-area-inset-top,14px)]">
        <div className="text-[25px] font-bold text-glow-text">Profile</div>
      </div>

      <div className="shrink-0 px-3.5 pt-3">
        <AffirmationCard />
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pt-3 scrollbar-none">
        {/* Profile info */}
        <Card className="mb-3">
          <div className="text-lg font-semibold text-glow-text">{profile?.display_name || "Glow User"}</div>
          <div className="text-xs text-glow-muted mt-1">
            Skin type: {profile?.skin_type || "Not set"} · Tier: {profile?.tier}
          </div>
        </Card>

        {/* Display name editing */}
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

        {/* Skin type */}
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

        {/* Skin concerns */}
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

        {/* Share & Invite */}
        <Card className="mb-3">
          <div className="text-[13px] font-medium text-glow-text mb-1">Share Your Routine</div>
          <div className="text-xs text-glow-muted mb-3">Generate a pretty card to share with friends</div>
          <ShareCard
            displayName={profile?.display_name || "Glow User"}
            items={items}
            streak={streak}
          />
        </Card>

        <Card className="mb-3">
          <div className="text-[13px] font-medium text-glow-text mb-1">Invite a Friend</div>
          <div className="text-xs text-glow-muted mb-3">Share your glow-up journey together</div>
          <InviteFriend displayName={profile?.display_name || "Glow User"} />
        </Card>

        {/* Push notifications + reminder time customization */}
        {push.supported && (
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
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile?.reminder_am_enabled ?? false}
                      onChange={(e) => update({ reminder_am_enabled: e.target.checked })}
                      className="h-4 w-4 accent-glow-primary"
                    />
                    <span className="text-sm text-glow-text">Morning reminder</span>
                  </label>
                  <input
                    type="time"
                    defaultValue={profile?.reminder_am_time || "08:00"}
                    onBlur={(e) => {
                      if (e.target.value && e.target.value !== profile?.reminder_am_time) {
                        update({ reminder_am_time: e.target.value, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
                      }
                    }}
                    disabled={!profile?.reminder_am_enabled}
                    className="rounded-lg border border-[#e0d6e8] px-2 py-1 text-sm text-glow-text disabled:opacity-40 focus:outline-none focus:border-glow-primary"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile?.reminder_pm_enabled ?? false}
                      onChange={(e) => update({ reminder_pm_enabled: e.target.checked })}
                      className="h-4 w-4 accent-glow-primary"
                    />
                    <span className="text-sm text-glow-text">Evening reminder</span>
                  </label>
                  <input
                    type="time"
                    defaultValue={profile?.reminder_pm_time || "20:00"}
                    onBlur={(e) => {
                      if (e.target.value && e.target.value !== profile?.reminder_pm_time) {
                        update({ reminder_pm_time: e.target.value, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
                      }
                    }}
                    disabled={!profile?.reminder_pm_enabled}
                    className="rounded-lg border border-[#e0d6e8] px-2 py-1 text-sm text-glow-text disabled:opacity-40 focus:outline-none focus:border-glow-primary"
                  />
                </div>
                <div className="text-[11px] text-glow-muted">Times are in your local timezone</div>
              </div>
            )}
          </Card>
        )}

        {/* Data & Privacy */}
        <Card className="mb-3">
          <div className="text-[13px] font-medium text-glow-text mb-3">Data & Privacy</div>
          <Button
            variant="secondary"
            className="w-full mb-2 text-sm"
            onClick={async () => {
              // Export all user data as JSON download
              const res = await fetch("/api/account/export");
              if (res.ok) {
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `glow-routine-export-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }
            }}
          >
            Export my data
          </Button>
          <Button variant="secondary" className="w-full mb-2 text-sm" onClick={() => setShowDeleteConfirm(true)}>
            Delete my account
          </Button>
          <p className="text-[11px] text-glow-muted text-center">
            This permanently deletes your account, all routines, check-ins, and photos.
          </p>
        </Card>

        {/* Delete confirmation */}
        {showDeleteConfirm && (
          <Card className="mb-3 border-red-200">
            <div className="text-sm font-semibold text-red-600 mb-2">Are you sure?</div>
            <p className="text-xs text-glow-muted mb-3">This cannot be undone. All your data will be permanently deleted.</p>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
              <Button variant="danger" className="flex-1" onClick={handleDeleteAccount} disabled={deleting}>
                {deleting ? "Deleting..." : "Delete everything"}
              </Button>
            </div>
          </Card>
        )}

        {/* Sign out */}
        <Button variant="secondary" className="w-full mb-6" onClick={signOut}>
          Sign out
        </Button>

        <div className="h-6" />
      </div>
    </div>
  );
}
