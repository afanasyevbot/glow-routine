import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { serverEnv } from "@/lib/env";

/**
 * POST /api/notifications/weekly
 *
 * Sends a weekly skin report push notification to all users
 * who have push subscriptions. Designed to run every Sunday.
 *
 * Protected by CRON_SECRET header check.
 */

const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(request: NextRequest) {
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

  // Get all push subscriptions
  const { data: subscriptions, error: subError } = await supabase
    .from("push_subscriptions")
    .select("endpoint, keys_p256dh, keys_auth, user_id");

  if (subError) {
    console.error("[notifications/weekly] subscription query error:", subError);
    return NextResponse.json({ error: subError.message }, { status: 500 });
  }

  if (!subscriptions || subscriptions.length === 0) {
    return NextResponse.json({ sent: 0, failed: 0, staleRemoved: 0 });
  }

  // Fetch profiles for all subscribed users in one query
  const userIds = Array.from(new Set(subscriptions.map((s) => s.user_id)));
  const { data: profileRows } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", userIds);

  const profileMap = new Map((profileRows || []).map((p) => [p.id, p]));

  let sent = 0;
  let failed = 0;
  const stale: string[] = [];

  for (const sub of subscriptions) {
    const profile = profileMap.get(sub.user_id);
    if (!profile) continue;

    // Fetch last 14 days of summaries for this user
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

    const { data: summaries } = await supabase
      .from("daily_summaries")
      .select("date, completion_pct, is_perfect_day, completed_items, total_items")
      .eq("user_id", sub.user_id)
      .gte("date", twoWeeksAgo.toISOString().split("T")[0])
      .order("date", { ascending: false });

    if (!summaries || summaries.length === 0) continue;

    // Compute this week's stats (last 7 days)
    const now = new Date();
    const thisWeek = summaries.filter((s) => {
      const diff = (now.getTime() - new Date(s.date + "T12:00:00").getTime()) / 86400000;
      return diff >= 0 && diff < 7;
    });

    if (thisWeek.length === 0) continue;

    const avgCompletion = Math.round(
      thisWeek.reduce((sum, s) => sum + Number(s.completion_pct), 0) / thisWeek.length,
    );
    const perfectDays = thisWeek.filter((s) => s.is_perfect_day).length;

    const name = profile.display_name || "Glow friend";
    const trendEmoji = avgCompletion >= 80 ? "🌟" : avgCompletion >= 50 ? "✨" : "💪";

    const payload = JSON.stringify({
      title: "Your weekly glow report is ready!",
      message: `${name}: ${avgCompletion}% avg this week${perfectDays > 0 ? `, ${perfectDays} perfect day${perfectDays > 1 ? "s" : ""}` : ""} ${trendEmoji}`,
      tag: "glow-weekly",
      url: "/streaks",
    });

    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.keys_p256dh, auth: sub.keys_auth } },
        payload,
      );
      sent++;
    } catch (err: unknown) {
      failed++;
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 410 || status === 404) {
        stale.push(sub.endpoint);
      }
    }
  }

  if (stale.length > 0) {
    await supabase.from("push_subscriptions").delete().in("endpoint", stale);
  }

  return NextResponse.json({ sent, failed, staleRemoved: stale.length });
}
