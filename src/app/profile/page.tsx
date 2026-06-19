"use client";
import { useEffect } from "react";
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
import { detectBrowserTimezone } from "@/lib/timezone";
import {
  DisplayNameCard,
  SkinTypeCard,
  SkinConcernsCard,
} from "./_sections/IdentityCards";
import { PushRemindersCard } from "./_sections/PushRemindersCard";
import { DataPrivacyCard } from "./_sections/DataPrivacyCard";

export default function ProfilePage() {
  const { profile, userId, update, loading } = useProfile();
  const { signOut } = useAuth();
  const { items } = useRoutine(userId);
  const { streak } = useStreaks(userId);
  const push = usePushNotifications();

  // Auto-detect and save timezone so push notifications fire at the correct
  // local time. Re-detect if it's missing OR still set to the 'UTC' default.
  useEffect(() => {
    if (!profile) return;
    const tz = detectBrowserTimezone();
    if (tz && tz !== profile.timezone) update({ timezone: tz });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  if (loading) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="shrink-0 border-b border-glow-border bg-white/70 px-5 pb-3 pt-[env(safe-area-inset-top,14px)] backdrop-blur">
          <div className="font-display text-[26px] font-semibold tracking-[-0.01em] text-glow-text">Profile</div>
        </div>
        <div className="shrink-0 px-3.5 pt-3"><AffirmationCard /></div>
        <div className="p-3.5"><SkeletonCard /><div className="h-3" /><SkeletonCard /></div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-glow-border bg-white/70 px-5 pb-3 pt-[env(safe-area-inset-top,14px)] backdrop-blur">
        <div className="font-display text-[26px] font-semibold tracking-[-0.01em] text-glow-text">Profile</div>
      </div>

      <div className="shrink-0 px-3.5 pt-3">
        <AffirmationCard />
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pt-3 scrollbar-none">
        <Card className="mb-3">
          <div className="text-lg font-semibold text-glow-text">{profile?.display_name || "Glow User"}</div>
          <div className="text-xs text-glow-muted mt-1">
            Skin type: {profile?.skin_type || "Not set"} · Tier: {profile?.tier}
          </div>
        </Card>

        <DisplayNameCard profile={profile} update={update} />
        <SkinTypeCard profile={profile} update={update} />
        <SkinConcernsCard profile={profile} update={update} />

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

        <PushRemindersCard profile={profile} push={push} update={update} />

        <DataPrivacyCard />

        <Button variant="secondary" className="w-full mb-6" onClick={signOut}>
          Sign out
        </Button>

        <div className="h-6" />
      </div>
    </div>
  );
}
