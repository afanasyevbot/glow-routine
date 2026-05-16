import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { serverEnv } from "@/lib/env";
import { parseHHMM } from "@/lib/parse-hhmm";

/**
 * POST /api/notifications/send
 *
 * Cron-triggered endpoint that sends push reminders to users
 * who have enabled AM/PM notifications and haven't started their routine today.
 *
 * Protected by CRON_SECRET header check.
 */

const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vapidSubject = process.env.VAPID_SUBJECT || "mailto:hello@glowroutine.app";
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

  if (!vapidPublicKey || !vapidPrivateKey) {
    return NextResponse.json({ error: "VAPID keys not configured" }, { status: 500 });
  }

  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serverEnv().SUPABASE_SERVICE_ROLE_KEY,
  );

  // Determine if this is AM or PM window based on UTC hour
  // We'll check each user's timezone to determine if it's their AM or PM time
  const now = new Date();

  // Get all push subscriptions
  const { data: subscriptions, error } = await supabase
    .from("push_subscriptions")
    .select("endpoint, keys_p256dh, keys_auth, user_id");

  if (error) {
    console.error("[notifications/send] query error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!subscriptions || subscriptions.length === 0) {
    return NextResponse.json({ sent: 0, failed: 0, staleRemoved: 0 });
  }

  // Fetch profiles for all subscribed users in one query
  const userIds = Array.from(new Set(subscriptions.map((s) => s.user_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, reminder_am_enabled, reminder_am_time, reminder_pm_enabled, reminder_pm_time, timezone")
    .in("id", userIds);

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

  let sent = 0;
  let failed = 0;
  const stale: string[] = [];        // delete: definitively gone (410/404) or too many soft failures
  const softFailed: string[] = [];   // bump consecutive_failures
  const succeeded: string[] = [];    // reset consecutive_failures to 0
  const SOFT_FAILURE_THRESHOLD = 3;

  // Pre-load current failure counts so we can decide when soft failures
  // have crossed the threshold without an extra round-trip per subscription.
  const { data: failureRows } = await supabase
    .from("push_subscriptions")
    .select("endpoint, consecutive_failures")
    .in("endpoint", subscriptions.map((s) => s.endpoint));
  const failureCounts = new Map((failureRows || []).map((r) => [r.endpoint, r.consecutive_failures ?? 0]));


  // Pass 1 — classify each subscription into a period (or skip). No DB queries
  // here; nudge-completion checks happen in one batched pass below.
  const WINDOW_MINUTES = 10;
  type Period = "morning" | "evening" | "am_nudge" | "pm_nudge";
  type Pending = {
    sub: typeof subscriptions[number];
    profile: NonNullable<ReturnType<typeof profileMap.get>>;
    period: Period;
    todayStr: string;
  };
  const pending: Pending[] = [];
  let skippedNoTz = 0;

  for (const sub of subscriptions) {
    const profile = profileMap.get(sub.user_id);
    if (!profile) continue;

    // Skip rather than guess: a CST fallback delivers reminders at the wrong
    // time for any user outside Central. profile/page.tsx auto-detects
    // timezone on first visit, so the gap should be small.
    if (!profile.timezone || profile.timezone === "UTC") {
      skippedNoTz++;
      continue;
    }
    const userNow = new Date(now.toLocaleString("en-US", { timeZone: profile.timezone }));
    const userTotalMinutes = userNow.getHours() * 60 + userNow.getMinutes();

    // Directional window: fire if we are within WINDOW_MINUTES AFTER the
    // scheduled time. e.g. reminder at 13:15, cron runs at 13:10 and 13:20 —
    //   13:10 → diff = -5 → negative → skip
    //   13:20 → diff = +5 → 0 ≤ 5 < 10 → send ✓
    // This guarantees exactly ONE send per cron cycle, for any reminder time.
    const isWithinWindow = (scheduled: string | null | undefined, fallback: string) => {
      const target = parseHHMM(scheduled) ?? parseHHMM(fallback)!;
      const diff = ((userTotalMinutes - target) + 1440) % 1440;
      return diff < WINDOW_MINUTES;
    };

    const nudgeWindowMinutes = (base: string | null | undefined, fallback: string) => {
      const base_mins = parseHHMM(base) ?? parseHHMM(fallback)!;
      return (base_mins + 120) % 1440;
    };

    let period: Period | null = null;
    if (profile.reminder_am_enabled && isWithinWindow(profile.reminder_am_time, "08:00")) {
      period = "morning";
    } else if (profile.reminder_pm_enabled && isWithinWindow(profile.reminder_pm_time, "20:00")) {
      period = "evening";
    } else {
      // Nudge windows: check AM first, then PM independently.
      // Must be separate checks (not else-if) so both can fire when both reminders are enabled.
      if (profile.reminder_am_enabled) {
        const nudgeMins = nudgeWindowMinutes(profile.reminder_am_time, "08:00");
        const diff = ((userTotalMinutes - nudgeMins) + 1440) % 1440;
        if (diff < WINDOW_MINUTES) period = "am_nudge";
      }
      if (!period && profile.reminder_pm_enabled) {
        const nudgeMins = nudgeWindowMinutes(profile.reminder_pm_time, "20:00");
        const diff = ((userTotalMinutes - nudgeMins) + 1440) % 1440;
        if (diff < WINDOW_MINUTES) period = "pm_nudge";
      }
    }

    if (!period) continue;

    const todayStr = `${userNow.getFullYear()}-${String(userNow.getMonth() + 1).padStart(2, "0")}-${String(userNow.getDate()).padStart(2, "0")}`;
    pending.push({ sub, profile, period, todayStr });
  }

  if (skippedNoTz > 0) {
    console.warn(`[notifications/send] skipped ${skippedNoTz} subs with missing/UTC timezone`);
  }

  // Pass 2 — batched completion check for nudge candidates.
  // Was N+1 (two queries per nudge sub). Now: at most 2 queries total.
  const nudgeCandidates = pending.filter((p) => p.period === "am_nudge" || p.period === "pm_nudge");
  const completedNudgeKeys = new Set<string>(); // `${userId}|${period}` for nudges to drop
  if (nudgeCandidates.length > 0) {
    const userIds = Array.from(new Set(nudgeCandidates.map((p) => p.sub.user_id)));
    const dates = Array.from(new Set(nudgeCandidates.map((p) => p.todayStr)));

    const { data: allItems } = await supabase
      .from("routine_items")
      .select("id, user_id, tab")
      .in("user_id", userIds)
      .in("tab", ["am", "supp-am", "pm", "supp-pm"])
      .is("deleted_at", null);

    const itemIdsForUser = new Map<string, Set<string>>(); // key: `${userId}|${tab}`
    const allItemIds: string[] = [];
    for (const it of allItems ?? []) {
      const key = `${it.user_id}|${it.tab}`;
      let s = itemIdsForUser.get(key);
      if (!s) { s = new Set(); itemIdsForUser.set(key, s); }
      s.add(it.id);
      allItemIds.push(it.id);
    }

    const checkinsByUserDate = new Map<string, Set<string>>(); // key: `${userId}|${date}` → completed itemIds
    if (allItemIds.length > 0) {
      const { data: allCheckins } = await supabase
        .from("check_ins")
        .select("user_id, date, routine_item_id")
        .in("user_id", userIds)
        .in("date", dates)
        .in("routine_item_id", allItemIds)
        .not("completed_at", "is", null);

      for (const ci of allCheckins ?? []) {
        const key = `${ci.user_id}|${ci.date}`;
        let s = checkinsByUserDate.get(key);
        if (!s) { s = new Set(); checkinsByUserDate.set(key, s); }
        s.add(ci.routine_item_id);
      }
    }

    for (const cand of nudgeCandidates) {
      const tabs = cand.period === "am_nudge" ? ["am", "supp-am"] : ["pm", "supp-pm"];
      const relevant = new Set<string>();
      for (const tab of tabs) {
        const s = itemIdsForUser.get(`${cand.sub.user_id}|${tab}`);
        if (s) s.forEach((id) => relevant.add(id));
      }
      if (relevant.size === 0) {
        // No items to nudge about — drop
        completedNudgeKeys.add(`${cand.sub.user_id}|${cand.period}`);
        continue;
      }
      const done = checkinsByUserDate.get(`${cand.sub.user_id}|${cand.todayStr}`) ?? new Set<string>();
      let completed = 0;
      relevant.forEach((id) => { if (done.has(id)) completed++; });
      if (completed >= relevant.size) {
        completedNudgeKeys.add(`${cand.sub.user_id}|${cand.period}`);
      }
    }
  }

  // Pass 3 — send pushes.
  for (const { sub, profile, period } of pending) {
    if ((period === "am_nudge" || period === "pm_nudge") &&
        completedNudgeKeys.has(`${sub.user_id}|${period}`)) {
      continue; // routine already done; no nudge
    }

    const name = profile.display_name || "Glow friend";
    const AM_NUDGE_MESSAGES = [
      `Still a few AM steps left, ${name} 🌅`,
      `Your AM routine isn't quite done yet ✨`,
      `Don't forget to finish your morning steps, ${name} 🫧`,
    ];
    const PM_NUDGE_MESSAGES = [
      `A few PM steps still missing, ${name} 🌙`,
      `Don't forget to finish your evening routine ✨`,
      `Quick check before bed — PM routine isn't done yet 🫧`,
    ];
    const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

    const payload = JSON.stringify(
      period === "morning"
        ? { title: "Good morning!", message: `${name}, time for your AM routine ✨`, tag: "glow-morning" }
        : period === "evening"
          ? { title: "Evening glow time!", message: `${name}, don't forget your PM routine 🌙`, tag: "glow-evening" }
          : period === "am_nudge"
            ? { title: "AM routine check-in 🌅", message: pick(AM_NUDGE_MESSAGES), tag: "glow-am-nudge", url: "/routine?tab=am" }
            : { title: "PM routine check-in 🌙", message: pick(PM_NUDGE_MESSAGES), tag: "glow-pm-nudge", url: "/routine?tab=pm" },
    );

    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.keys_p256dh, auth: sub.keys_auth },
        },
        payload,
      );
      sent++;
      succeeded.push(sub.endpoint);
    } catch (err: unknown) {
      failed++;
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 410 || status === 404) {
        // Definitively gone — drop immediately
        stale.push(sub.endpoint);
      } else {
        // Soft failure (timeout, 5xx, network). Bump counter; if this push
        // pushes it over the threshold, drop the sub.
        const next = (failureCounts.get(sub.endpoint) ?? 0) + 1;
        if (next >= SOFT_FAILURE_THRESHOLD) {
          stale.push(sub.endpoint);
        } else {
          softFailed.push(sub.endpoint);
        }
      }
    }
  }

  if (stale.length > 0) {
    await supabase.from("push_subscriptions").delete().in("endpoint", stale);
  }
  if (softFailed.length > 0) {
    // Bump per-row counter via RPC-style update; one round-trip per failure
    // is acceptable given small N. If this list ever grows large, replace
    // with a single statement using `update ... set ... = ... + 1 from values`.
    const nowIso = new Date().toISOString();
    await Promise.all(
      softFailed.map((endpoint) =>
        supabase
          .from("push_subscriptions")
          .update({
            consecutive_failures: (failureCounts.get(endpoint) ?? 0) + 1,
            last_failed_at: nowIso,
          })
          .eq("endpoint", endpoint),
      ),
    );
  }
  if (succeeded.length > 0) {
    await supabase
      .from("push_subscriptions")
      .update({ consecutive_failures: 0, last_failed_at: null })
      .in("endpoint", succeeded);
  }

  return NextResponse.json({ sent, failed, staleRemoved: stale.length });
}
