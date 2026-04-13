# GLOW Routine Engagement & Social Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 5 engagement features: milestone badges, weekly skin report, shareable routine card, invite a friend, and push notifications.

**Architecture:** Features are independent — each can ship separately. Badges and weekly report are computed from existing `daily_summaries` data (no new tables). Shareable card uses Canvas API to render a graphic. Push notifications use Web Push with VAPID keys, stored in a new `push_subscriptions` Supabase table, triggered by Vercel Cron. Invite uses the Web Share API.

**Tech Stack:** Next.js 14, Supabase (Postgres + Auth), Serwist (service worker), Tailwind CSS, Vercel Cron, web-push (npm), Canvas API, Web Share API.

---

## File Map

```
src/
├── lib/
│   ├── badges.ts                    # CREATE — badge definitions + computation
│   ├── weekly-report.ts             # CREATE — weekly report computation
│   ├── notifications.ts             # CREATE — client-side push subscription
│   └── share.ts                     # CREATE — shareable card canvas renderer + invite link
├── hooks/
│   ├── useBadges.ts                 # CREATE — hook for badge state
│   └── usePushNotifications.ts      # CREATE — hook for push sub UI
├── components/
│   ├── BadgeGrid.tsx                # CREATE — badge display grid
│   ├── BadgeToast.tsx               # CREATE — newly-earned badge popup
│   ├── WeeklyReport.tsx             # CREATE — weekly report card
│   ├── ShareCard.tsx                # CREATE — shareable routine card UI
│   └── InviteFriend.tsx             # CREATE — invite friend UI
├── app/
│   ├── streaks/page.tsx             # MODIFY — add BadgeGrid + WeeklyReport
│   ├── profile/page.tsx             # MODIFY — add notification toggle + invite
│   └── api/
│       ├── notifications/
│       │   ├── subscribe/route.ts   # CREATE — save push subscription
│       │   └── send/route.ts        # CREATE — send push (called by cron)
│       └── share/
│           └── card/route.ts        # CREATE — generate share card image (server)
├── serwist.config.ts                # MODIFY — add push + notificationclick handlers
supabase/
└── migrations/
    └── 20260412_engagement.sql      # CREATE — push_subscriptions table
vercel.json                          # CREATE — cron schedule for notifications
```

---

## Task 1: Milestone Badges (computed, no DB)

Badge definitions are pure functions over existing `daily_summaries` and `check_ins` data. No new tables needed.

**Files:**
- Create: `src/lib/badges.ts`
- Create: `src/hooks/useBadges.ts`
- Create: `src/components/BadgeGrid.tsx`
- Create: `src/components/BadgeToast.tsx`
- Modify: `src/app/streaks/page.tsx`

### Badge definitions

| Badge | ID | Condition |
|---|---|---|
| First Glow | `first-glow` | 1+ perfect day |
| Week Warrior | `week-warrior` | 7-day streak |
| Monthly Maven | `monthly-maven` | 30-day streak |
| Perfect Week | `perfect-week` | 7 consecutive perfect days |
| Century Club | `century-club` | 100+ total completed items |
| Consistency Queen | `consistency-queen` | 90%+ avg completion over 30 days |
| Early Bird | `early-bird` | Completed AM routine before 9am (5 times) |
| Night Owl | `night-owl` | Completed PM routine before 10pm (5 times) |

- [ ] **Step 1: Create badge definitions and computation logic**

Create `src/lib/badges.ts`:

```typescript
export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;      // SVG path or simple icon
  color: string;     // tailwind color class
  earned: boolean;
  progress: number;  // 0-1
  target: number;
}

export const BADGE_DEFS = [
  { id: "first-glow", name: "First Glow", description: "Complete your first perfect day", icon: "sparkle", color: "text-yellow-500", target: 1 },
  { id: "week-warrior", name: "Week Warrior", description: "Maintain a 7-day streak", icon: "fire", color: "text-orange-500", target: 7 },
  { id: "monthly-maven", name: "Monthly Maven", description: "Maintain a 30-day streak", icon: "crown", color: "text-purple-500", target: 30 },
  { id: "perfect-week", name: "Perfect Week", description: "7 consecutive perfect days", icon: "star", color: "text-pink-500", target: 7 },
  { id: "century-club", name: "Century Club", description: "Complete 100 check-ins", icon: "gem", color: "text-blue-500", target: 100 },
  { id: "consistency-queen", name: "Consistency Queen", description: "90%+ avg completion for 30 days", icon: "heart", color: "text-rose-500", target: 90 },
] as const;

export type BadgeId = typeof BADGE_DEFS[number]["id"];

export interface BadgeState extends Badge {}

export function computeBadges(
  streak: number,
  totalPerfectDays: number,
  summaries: { date: string; completion_pct: number; is_perfect_day: boolean; completed_items: number }[],
): BadgeState[] {
  const totalCompleted = summaries.reduce((sum, s) => sum + s.completed_items, 0);
  const last30 = summaries.slice(0, 30);
  const avgPct = last30.length > 0 ? last30.reduce((sum, s) => sum + s.completion_pct, 0) / last30.length : 0;

  // Count consecutive perfect days for "perfect week"
  let consecutivePerfect = 0;
  let maxConsecutivePerfect = 0;
  for (const s of summaries) {
    if (s.is_perfect_day) {
      consecutivePerfect++;
      maxConsecutivePerfect = Math.max(maxConsecutivePerfect, consecutivePerfect);
    } else {
      consecutivePerfect = 0;
    }
  }

  return BADGE_DEFS.map((def) => {
    let progress = 0;
    let earned = false;

    switch (def.id) {
      case "first-glow":
        progress = Math.min(totalPerfectDays, 1);
        earned = totalPerfectDays >= 1;
        break;
      case "week-warrior":
        progress = Math.min(streak / 7, 1);
        earned = streak >= 7;
        break;
      case "monthly-maven":
        progress = Math.min(streak / 30, 1);
        earned = streak >= 30;
        break;
      case "perfect-week":
        progress = Math.min(maxConsecutivePerfect / 7, 1);
        earned = maxConsecutivePerfect >= 7;
        break;
      case "century-club":
        progress = Math.min(totalCompleted / 100, 1);
        earned = totalCompleted >= 100;
        break;
      case "consistency-queen":
        progress = Math.min(avgPct / 90, 1);
        earned = last30.length >= 30 && avgPct >= 90;
        break;
    }

    return { ...def, earned, progress };
  });
}
```

- [ ] **Step 2: Create useBadges hook**

Create `src/hooks/useBadges.ts`:

```typescript
"use client";
import { useMemo } from "react";
import { computeBadges, type BadgeState } from "@/lib/badges";

export function useBadges(
  streak: number,
  totalPerfectDays: number,
  summaries: { date: string; completion_pct: number; is_perfect_day: boolean; completed_items: number }[],
): BadgeState[] {
  return useMemo(
    () => computeBadges(streak, totalPerfectDays, summaries),
    [streak, totalPerfectDays, summaries],
  );
}
```

- [ ] **Step 3: Create BadgeGrid component**

Create `src/components/BadgeGrid.tsx`:

```tsx
"use client";
import type { BadgeState } from "@/lib/badges";
import { BadgeIcon } from "@/components/BadgeIcon";

export function BadgeGrid({ badges }: { badges: BadgeState[] }) {
  const earned = badges.filter((b) => b.earned);
  const locked = badges.filter((b) => !b.earned);

  return (
    <div>
      <div className="flex items-center gap-2 mb-2 mx-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-glow-muted">
          Badges ({earned.length}/{badges.length})
        </span>
        <div className="flex-1 h-px bg-glow-border" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {badges.map((badge) => (
          <div
            key={badge.id}
            className={`rounded-xl border p-3 text-center ${
              badge.earned
                ? "border-glow-primary bg-white"
                : "border-glow-border bg-[#faf8f6] opacity-50"
            }`}
          >
            <div className={`text-2xl mb-1 ${badge.earned ? badge.color : "grayscale"}`}>
              <BadgeIcon icon={badge.icon} earned={badge.earned} />
            </div>
            <div className="text-[11px] font-medium text-glow-text leading-tight">{badge.name}</div>
            {!badge.earned && (
              <div className="mt-1.5 h-[4px] rounded bg-[#f0e6f5] overflow-hidden">
                <div
                  className="h-full rounded bg-glow-primary transition-[width]"
                  style={{ width: `${Math.round(badge.progress * 100)}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create BadgeIcon component**

Create `src/components/BadgeIcon.tsx` with SVG icons for each badge type (sparkle, fire, crown, star, gem, heart) — same minimalist line-art style as CategoryIcon.

- [ ] **Step 5: Add BadgeGrid to streaks page**

Modify `src/app/streaks/page.tsx`:
- Import `useBadges` and `BadgeGrid`
- After the existing streak cards, add:
```tsx
<div className="mt-3">
  <BadgeGrid badges={badges} />
</div>
```
- Compute badges: `const badges = useBadges(streak, totalPerfectDays, summaries);`

- [ ] **Step 6: Commit**

```bash
git add src/lib/badges.ts src/hooks/useBadges.ts src/components/BadgeGrid.tsx src/components/BadgeIcon.tsx src/app/streaks/page.tsx
git commit -m "feat: add milestone badges to streaks page"
```

---

## Task 2: Weekly Skin Report

A card that shows on the streaks page (or home page) on Sundays with a weekly recap: completion rate, streak, and top badge progress.

**Files:**
- Create: `src/lib/weekly-report.ts`
- Create: `src/components/WeeklyReport.tsx`
- Modify: `src/app/streaks/page.tsx`

- [ ] **Step 1: Create weekly report computation**

Create `src/lib/weekly-report.ts`:

```typescript
import type { DailySummary } from "@/lib/db/summaries";

export interface WeeklyReportData {
  weekStart: string;    // YYYY-MM-DD (Monday)
  weekEnd: string;      // YYYY-MM-DD (Sunday)
  totalDays: number;    // days with data (up to 7)
  perfectDays: number;
  avgCompletion: number; // 0-100
  totalCompleted: number;
  totalItems: number;
  streak: number;
  trend: "up" | "down" | "flat"; // vs previous week
}

export function computeWeeklyReport(
  summaries: DailySummary[],
  streak: number,
): WeeklyReportData | null {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  if (dayOfWeek !== 0) return null; // Only show on Sundays

  // Get this week's summaries (Mon-Sun)
  const thisWeek = summaries.filter((s) => {
    const d = new Date(s.date + "T12:00:00");
    const diff = (today.getTime() - d.getTime()) / 86400000;
    return diff >= 0 && diff < 7;
  });

  // Get previous week for trend
  const prevWeek = summaries.filter((s) => {
    const d = new Date(s.date + "T12:00:00");
    const diff = (today.getTime() - d.getTime()) / 86400000;
    return diff >= 7 && diff < 14;
  });

  if (thisWeek.length === 0) return null;

  const avgThis = thisWeek.reduce((s, d) => s + d.completion_pct, 0) / thisWeek.length;
  const avgPrev = prevWeek.length > 0
    ? prevWeek.reduce((s, d) => s + d.completion_pct, 0) / prevWeek.length
    : avgThis;

  const trend = avgThis > avgPrev + 5 ? "up" : avgThis < avgPrev - 5 ? "down" : "flat";

  // Compute week start (Monday)
  const monday = new Date(today);
  monday.setDate(today.getDate() - 6);
  const weekStart = monday.toISOString().slice(0, 10);
  const weekEnd = today.toISOString().slice(0, 10);

  return {
    weekStart,
    weekEnd,
    totalDays: thisWeek.length,
    perfectDays: thisWeek.filter((s) => s.is_perfect_day).length,
    avgCompletion: Math.round(avgThis),
    totalCompleted: thisWeek.reduce((s, d) => s + d.completed_items, 0),
    totalItems: thisWeek.reduce((s, d) => s + d.total_items, 0),
    streak,
    trend,
  };
}
```

- [ ] **Step 2: Create WeeklyReport component**

Create `src/components/WeeklyReport.tsx`:

```tsx
"use client";
import type { WeeklyReportData } from "@/lib/weekly-report";
import { Card } from "@/components/ui/Card";

const TREND_LABEL = { up: "Trending up!", down: "Room to grow", flat: "Holding steady" };

export function WeeklyReport({ report }: { report: WeeklyReportData }) {
  return (
    <Card className="mb-3 border-glow-primary border-opacity-30">
      <div className="text-[10px] font-bold uppercase tracking-widest text-glow-primary-light mb-2">
        Weekly Recap
      </div>
      <div className="grid grid-cols-3 gap-3 text-center mb-3">
        <div>
          <div className="text-xl font-bold text-glow-primary">{report.avgCompletion}%</div>
          <div className="text-[10px] text-glow-muted">Avg completion</div>
        </div>
        <div>
          <div className="text-xl font-bold text-glow-primary">{report.perfectDays}</div>
          <div className="text-[10px] text-glow-muted">Perfect days</div>
        </div>
        <div>
          <div className="text-xl font-bold text-glow-primary">{report.streak}</div>
          <div className="text-[10px] text-glow-muted">Day streak</div>
        </div>
      </div>
      <div className="text-center text-xs font-medium text-glow-muted">
        {report.totalCompleted} of {report.totalItems} items completed &middot; {TREND_LABEL[report.trend]}
      </div>
    </Card>
  );
}
```

- [ ] **Step 3: Add WeeklyReport to streaks page**

Modify `src/app/streaks/page.tsx`:
- Import `computeWeeklyReport` and `WeeklyReport`
- Compute: `const weeklyReport = computeWeeklyReport(summaries, streak);`
- Render above the streak card:
```tsx
{weeklyReport && <WeeklyReport report={weeklyReport} />}
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/weekly-report.ts src/components/WeeklyReport.tsx src/app/streaks/page.tsx
git commit -m "feat: add weekly skin report on Sundays"
```

---

## Task 3: Shareable Routine Card

Generate a pretty graphic of the user's routine that can be shared via Web Share API or downloaded.

**Files:**
- Create: `src/lib/share.ts`
- Create: `src/components/ShareCard.tsx`
- Modify: `src/app/profile/page.tsx`

- [ ] **Step 1: Create canvas-based card renderer**

Create `src/lib/share.ts`:

```typescript
import type { RoutineItem } from "@/lib/db/routines";
import { CATEGORIES, TABS, type Tab } from "@/lib/constants";

export async function renderRoutineCard(
  displayName: string,
  items: RoutineItem[],
  streak: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#f5eef8");
  grad.addColorStop(1, "#fbeaf0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Title
  ctx.fillStyle = "#a066a0";
  ctx.font = "bold 64px -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GLOW ROUTINE", W / 2, 140);

  // Subtitle
  ctx.fillStyle = "#8e8e93";
  ctx.font = "32px -apple-system, sans-serif";
  ctx.fillText(`${displayName}'s daily routine`, W / 2, 200);

  // Streak badge
  ctx.fillStyle = "#a066a0";
  ctx.font = "bold 48px -apple-system, sans-serif";
  ctx.fillText(`${streak} day streak`, W / 2, 280);

  // Routine items grouped by tab
  let y = 360;
  const tabs: Tab[] = ["am", "supp-am", "supp-pm", "pm"];

  for (const tab of tabs) {
    const tabItems = items.filter((i) => i.tab === tab && i.is_active);
    if (tabItems.length === 0) continue;

    // Tab header
    ctx.fillStyle = "#a066a0";
    ctx.font = "bold 36px -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(TABS[tab].label, 80, y);
    y += 20;

    // Divider line
    ctx.strokeStyle = "#e0c8e0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, y);
    ctx.lineTo(W - 80, y);
    ctx.stroke();
    y += 40;

    // Items
    ctx.font = "32px -apple-system, sans-serif";
    for (const item of tabItems) {
      const cat = CATEGORIES[item.category as keyof typeof CATEGORIES] || CATEGORIES.other;
      ctx.fillStyle = "#1c1c1e";
      ctx.fillText(`${cat.label}: ${item.name}`, 100, y);
      if (item.dose) {
        ctx.fillStyle = "#8e8e93";
        ctx.font = "26px -apple-system, sans-serif";
        ctx.fillText(item.dose, 100, y + 34);
        ctx.font = "32px -apple-system, sans-serif";
        y += 34;
      }
      y += 52;
    }
    y += 20;
  }

  // Footer
  ctx.fillStyle = "#c084a8";
  ctx.font = "28px -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("glow from the inside out", W / 2, H - 80);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), "image/png");
  });
}

export async function shareRoutineCard(blob: Blob, displayName: string): Promise<boolean> {
  const file = new File([blob], "glow-routine.png", { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: "My GLOW Routine",
      text: `Check out ${displayName}'s skincare routine!`,
      files: [file],
    });
    return true;
  }

  // Fallback: download
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "glow-routine.png";
  a.click();
  URL.revokeObjectURL(url);
  return false;
}
```

- [ ] **Step 2: Create ShareCard component**

Create `src/components/ShareCard.tsx`:

```tsx
"use client";
import { useState } from "react";
import { renderRoutineCard, shareRoutineCard } from "@/lib/share";
import { Button } from "@/components/ui/Button";
import type { RoutineItem } from "@/lib/db/routines";

interface ShareCardProps {
  displayName: string;
  items: RoutineItem[];
  streak: number;
}

export function ShareCard({ displayName, items, streak }: ShareCardProps) {
  const [sharing, setSharing] = useState(false);

  async function handleShare() {
    setSharing(true);
    try {
      const blob = await renderRoutineCard(displayName, items, streak);
      await shareRoutineCard(blob, displayName);
    } catch (err) {
      console.error("Share failed:", err);
    } finally {
      setSharing(false);
    }
  }

  return (
    <Button onClick={handleShare} disabled={sharing} className="w-full">
      {sharing ? "Generating..." : "Share My Routine"}
    </Button>
  );
}
```

- [ ] **Step 3: Add ShareCard to profile page**

Modify `src/app/profile/page.tsx`:
- Import `ShareCard`
- Add the share section below existing profile cards — needs userId to fetch routine items and streak:
```tsx
<Card className="mb-3">
  <div className="text-[13px] font-medium text-glow-text mb-2">Share Your Routine</div>
  <div className="text-xs text-glow-muted mb-3">Generate a pretty card of your routine to share with friends</div>
  <ShareCard displayName={profile?.display_name || "Glow User"} items={items} streak={streak} />
</Card>
```
- Add `useRoutine` and `useStreaks` hooks to profile page for data.

- [ ] **Step 4: Commit**

```bash
git add src/lib/share.ts src/components/ShareCard.tsx src/app/profile/page.tsx
git commit -m "feat: add shareable routine card with Web Share API"
```

---

## Task 4: Invite a Friend

Simple share link with a personalized message. Uses Web Share API (native share sheet on mobile).

**Files:**
- Create: `src/components/InviteFriend.tsx`
- Modify: `src/app/profile/page.tsx`

- [ ] **Step 1: Create InviteFriend component**

Create `src/components/InviteFriend.tsx`:

```tsx
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

const APP_URL = "https://glow-routine-seven.vercel.app";

interface InviteFriendProps {
  displayName: string;
}

export function InviteFriend({ displayName }: InviteFriendProps) {
  const [copied, setCopied] = useState(false);

  const message = `${displayName} wants you to join GLOW Routine! Track your skincare routine, build streaks, and glow together.`;
  const shareUrl = `${APP_URL}/signup`;

  async function handleInvite() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join GLOW Routine",
          text: message,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share failed — fall through to clipboard
      }
    }

    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(`${message}\n${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard failed silently
    }
  }

  return (
    <Button onClick={handleInvite} variant="secondary" className="w-full">
      {copied ? "Link Copied!" : "Invite a Friend"}
    </Button>
  );
}
```

- [ ] **Step 2: Add InviteFriend to profile page**

Modify `src/app/profile/page.tsx`:
- Import `InviteFriend`
- Add below the Share Card section:
```tsx
<Card className="mb-3">
  <div className="text-[13px] font-medium text-glow-text mb-2">Invite a Friend</div>
  <div className="text-xs text-glow-muted mb-3">Share your glow-up journey with a partner or friend</div>
  <InviteFriend displayName={profile?.display_name || "Glow User"} />
</Card>
```

- [ ] **Step 3: Commit**

```bash
git add src/components/InviteFriend.tsx src/app/profile/page.tsx
git commit -m "feat: add invite a friend via Web Share API"
```

---

## Task 5: Push Notifications (AM/PM Reminders)

Web Push notifications using VAPID keys. Client subscribes, subscription stored in Supabase, Vercel Cron calls an API route to send reminders.

**Prerequisites:**
- Generate VAPID key pair: `npx web-push generate-vapid-keys`
- Add to Vercel env vars: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL`

**Files:**
- Create: `supabase/migrations/20260412_engagement.sql`
- Create: `src/lib/notifications.ts`
- Create: `src/hooks/usePushNotifications.ts`
- Create: `src/app/api/notifications/subscribe/route.ts`
- Create: `src/app/api/notifications/send/route.ts`
- Modify: `serwist.config.ts`
- Modify: `src/app/profile/page.tsx`
- Create: `vercel.json`

- [ ] **Step 1: Create push_subscriptions table**

Create `supabase/migrations/20260412_engagement.sql`:

```sql
-- Push notification subscriptions
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  endpoint text not null,
  keys_p256dh text not null,
  keys_auth text not null,
  created_at timestamptz default now(),
  unique (user_id, endpoint)
);

alter table push_subscriptions enable row level security;

create policy "Users manage own subscriptions"
  on push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

Apply migration:
```bash
npx supabase db push
```

- [ ] **Step 2: Install web-push**

```bash
npm install web-push
npm install -D @types/web-push
```

- [ ] **Step 3: Generate VAPID keys**

```bash
npx web-push generate-vapid-keys
```

Add to `.env.local`:
```
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<public key>
VAPID_PRIVATE_KEY=<private key>
VAPID_EMAIL=mailto:niccum08@gmail.com
```

Add same env vars to Vercel project settings.

- [ ] **Step 4: Create client-side notification helper**

Create `src/lib/notifications.ts`:

```typescript
export async function subscribeToPush(): Promise<PushSubscriptionJSON | null> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return null;

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return null;

  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  if (existing) return existing.toJSON();

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
  });

  return subscription.toJSON();
}

export async function unsubscribeFromPush(): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return true;
  return subscription.unsubscribe();
}

export function isPushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
```

- [ ] **Step 5: Create usePushNotifications hook**

Create `src/hooks/usePushNotifications.ts`:

```typescript
"use client";
import { useState, useEffect } from "react";
import { subscribeToPush, unsubscribeFromPush, isPushSupported } from "@/lib/notifications";

export function usePushNotifications() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSupported(isPushSupported());
    // Check current subscription state
    if (isPushSupported()) {
      navigator.serviceWorker.ready.then((reg) =>
        reg.pushManager.getSubscription().then((sub) => setEnabled(!!sub))
      );
    }
  }, []);

  async function toggle() {
    setLoading(true);
    try {
      if (enabled) {
        await unsubscribeFromPush();
        await fetch("/api/notifications/subscribe", { method: "DELETE" });
        setEnabled(false);
      } else {
        const sub = await subscribeToPush();
        if (sub) {
          await fetch("/api/notifications/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub),
          });
          setEnabled(true);
        }
      }
    } catch (err) {
      console.error("Push toggle failed:", err);
    } finally {
      setLoading(false);
    }
  }

  return { supported, enabled, loading, toggle };
}
```

- [ ] **Step 6: Create subscribe API route**

Create `src/app/api/notifications/subscribe/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sub = await request.json();

  const { error } = await supabase.from("push_subscriptions").upsert({
    user_id: user.id,
    endpoint: sub.endpoint,
    keys_p256dh: sub.keys.p256dh,
    keys_auth: sub.keys.auth,
  }, { onConflict: "user_id,endpoint" });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function DELETE() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await supabase.from("push_subscriptions").delete().eq("user_id", user.id);
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 7: Create send API route (called by cron)**

Create `src/app/api/notifications/send/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

webpush.setVapidDetails(
  process.env.VAPID_EMAIL!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!,
);

// Service-role client for cross-user queries
function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getAdminClient();
  const hour = new Date().getHours();
  const isAM = hour >= 7 && hour <= 10;
  const isPM = hour >= 19 && hour <= 22;

  if (!isAM && !isPM) {
    return NextResponse.json({ message: "Outside notification window" });
  }

  const today = new Date().toISOString().slice(0, 10);
  const period = isAM ? "AM" : "PM";

  // Get all subscriptions
  const { data: subs } = await admin.from("push_subscriptions").select("*");
  if (!subs || subs.length === 0) {
    return NextResponse.json({ message: "No subscriptions" });
  }

  // For each user, check if they have check-ins for today
  let sent = 0;
  for (const sub of subs) {
    const { data: checkIns } = await admin
      .from("check_ins")
      .select("id")
      .eq("user_id", sub.user_id)
      .eq("date", today)
      .eq("completed", true)
      .limit(1);

    // Skip if they've already started their routine
    if (checkIns && checkIns.length > 0) continue;

    const payload = JSON.stringify({
      title: `${period} Routine Reminder`,
      message: isAM
        ? "Good morning! Time to start your skincare routine."
        : "Don't forget your PM skincare routine before bed!",
      tag: `${period.toLowerCase()}-reminder`,
    });

    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.keys_p256dh, auth: sub.keys_auth } },
        payload,
      );
      sent++;
    } catch (err: any) {
      // Remove expired subscriptions
      if (err.statusCode === 404 || err.statusCode === 410) {
        await admin.from("push_subscriptions").delete().eq("id", sub.id);
      }
    }
  }

  return NextResponse.json({ sent });
}
```

- [ ] **Step 8: Add push event handler to service worker**

Modify `serwist.config.ts` — add after the existing serwist setup:

```typescript
serwist.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  const options: NotificationOptions = {
    body: data.message || "Time for your routine!",
    icon: "/icon-192x192.png",
    badge: "/icon-192x192.png",
    tag: data.tag || "glow-reminder",
    requireInteraction: false,
  };
  event.waitUntil(
    self.registration.showNotification(data.title || "GLOW Routine", options),
  );
});

serwist.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow("/routine");
    }),
  );
});
```

- [ ] **Step 9: Add notification toggle to profile page**

Modify `src/app/profile/page.tsx`:
- Import `usePushNotifications`
- Add a toggle card:
```tsx
{push.supported && (
  <Card className="mb-3">
    <div className="flex items-center justify-between">
      <div>
        <div className="text-[13px] font-medium text-glow-text">Push Reminders</div>
        <div className="text-xs text-glow-muted mt-0.5">AM & PM routine reminders</div>
      </div>
      <button
        onClick={push.toggle}
        disabled={push.loading}
        className={`w-12 h-7 rounded-full transition-colors ${
          push.enabled ? "bg-glow-primary" : "bg-gray-300"
        }`}
      >
        <div className={`h-5 w-5 rounded-full bg-white shadow transition-transform mx-1 ${
          push.enabled ? "translate-x-5" : "translate-x-0"
        }`} />
      </button>
    </div>
  </Card>
)}
```

- [ ] **Step 10: Create Vercel cron config**

Create `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/notifications/send",
      "schedule": "0 8,21 * * *"
    }
  ]
}
```

This runs at 8am and 9pm UTC daily. Adjust based on user timezone.

- [ ] **Step 11: Add CRON_SECRET to env**

Generate a random secret and add to `.env.local` and Vercel:
```
CRON_SECRET=<random-string>
```

Vercel cron automatically includes the `authorization: Bearer <CRON_SECRET>` header.

- [ ] **Step 12: Commit**

```bash
git add supabase/migrations/20260412_engagement.sql src/lib/notifications.ts src/hooks/usePushNotifications.ts src/app/api/notifications/ serwist.config.ts src/app/profile/page.tsx vercel.json
git commit -m "feat: add push notifications with AM/PM reminders"
```

---

## Execution Order

1. **Task 1: Badges** — standalone, highest user impact
2. **Task 2: Weekly Report** — builds on same data, quick win
3. **Task 3: Shareable Card** — standalone, drives growth
4. **Task 4: Invite a Friend** — pairs well with share card
5. **Task 5: Push Notifications** — most complex, save for last

Each task can be deployed independently after completion.
