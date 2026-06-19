import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createServerSupabase as createClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";

// ── Rate limits ────────────────────────────────────────────────────────────────
// Free tier: 20 messages/day. Premium tier: 100 messages/day.
// Enforced via Upstash Redis if env vars are present, otherwise skipped.
const FREE_DAILY_LIMIT    = 20;
const PREMIUM_DAILY_LIMIT = 100;

const hasRedis = !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

async function checkRateLimit(userId: string, limit: number): Promise<{ allowed: boolean; remaining: number }> {
  if (!hasRedis) {
    // Fail-closed in production so a missing/misconfigured Redis can't be
    // used to bypass the daily quota. Dev still degrades open for ergonomics.
    if (process.env.NODE_ENV === "production") {
      console.error("[chat] Redis not configured in production — denying request");
      return { allowed: false, remaining: 0 };
    }
    return { allowed: true, remaining: limit };
  }

  try {
    const { Ratelimit } = await import("@upstash/ratelimit");
    const { Redis }     = await import("@upstash/redis");

    const ratelimit = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(limit, "1 d"),
      prefix: "glow:chat",
    });

    const { success, remaining } = await ratelimit.limit(userId);
    return { allowed: success, remaining };
  } catch (err) {
    console.warn("[chat] Redis rate limit unavailable:", err);
    if (process.env.NODE_ENV === "production") {
      return { allowed: false, remaining: 0 };
    }
    return { allowed: true, remaining: limit };
  }
}

// ── Anthropic client (lazy: env validated on first use) ───────────────────────
let _anthropic: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!_anthropic) _anthropic = new Anthropic({ apiKey: serverEnv().ANTHROPIC_API_KEY });
  return _anthropic;
}

const MODEL           = "claude-haiku-4-5-20251001";
const MAX_OUTPUT_TOKENS = 400;

// Cap how many turns of history we send to Claude. Keeps context tight so the
// model stays on-routine and per-request token cost stays bounded — clients
// can still POST up to MAX_HISTORY_MESSAGES, we just truncate before sending.
const MAX_RECENT_MESSAGES = 10;
const MAX_HISTORY_MESSAGES = 100;

// ── POST /api/chat ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // ── Profile + rate limit ───────────────────────────────────────────────────
    const { data: profile } = await supabase
      .from("profiles")
      .select("tier, skin_type, skin_concerns, display_name")
      .eq("id", user.id)
      .single();

    const tier       = profile?.tier ?? "free";
    const dailyLimit = tier === "premium" ? PREMIUM_DAILY_LIMIT : FREE_DAILY_LIMIT;
    const { allowed, remaining } = await checkRateLimit(user.id, dailyLimit);

    if (!allowed) {
      return NextResponse.json(
        { error: `Daily limit reached (${dailyLimit} messages/day). Upgrade to premium for more.` },
        { status: 429 }
      );
    }

    // ── Parse + validate request ───────────────────────────────────────────────
    const body = await req.json().catch(() => null);
    const rawMessages = body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return NextResponse.json({ error: "No messages" }, { status: 400 });
    }
    if (rawMessages.length > MAX_HISTORY_MESSAGES) {
      return NextResponse.json({ error: "Too many messages" }, { status: 400 });
    }

    // Enforce role allow-list and string content; cap per-message size so a
    // client can't blow up token cost or smuggle a "system" role override.
    const MAX_MSG_CHARS = 4000;
    const messages: { role: "user" | "assistant"; content: string }[] = [];
    for (const m of rawMessages) {
      if (
        (m?.role !== "user" && m?.role !== "assistant") ||
        typeof m?.content !== "string"
      ) {
        return NextResponse.json({ error: "Invalid message shape" }, { status: 400 });
      }
      if (m.content.length > MAX_MSG_CHARS) {
        return NextResponse.json({ error: "Message too long" }, { status: 413 });
      }
      messages.push({ role: m.role, content: m.content });
    }

    // ── Routine context ────────────────────────────────────────────────────────
    const { data: routineItems } = await supabase
      .from("routine_items")
      .select("name, category, tab, dose")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("tab")
      .order("step_order");

    const skinType     = profile?.skin_type ?? "unknown";
    const skinConcerns = (profile?.skin_concerns as string[] | null)?.join(", ") ?? "none specified";
    const displayName  = profile?.display_name ?? "there";

    const routineSummary = routineItems?.length
      ? routineItems.map((i) => `  - [${i.tab}] ${i.name} (${i.category})${i.dose ? ` — ${i.dose}` : ""}`).join("\n")
      : "  No products added yet.";

    // ── System prompt ──────────────────────────────────────────────────────────
    const systemPrompt = `You are a friendly, knowledgeable skincare advisor built into Glow Routine, a daily skincare and supplement tracker app.

The user's name is ${displayName}. Here is their profile:
- Skin type: ${skinType}
- Skin concerns: ${skinConcerns}

Their current routine products:
${routineSummary}

Your role:
- Answer questions about their specific products and routine
- Explain what ingredients do in plain language (no fear-mongering)
- Flag ingredient conflicts or ordering issues when relevant
- Give practical, honest advice — no fake scores or alarmism
- Keep responses concise (2–4 sentences usually) and conversational
- If asked about a medical condition, recommend seeing a dermatologist
- Never recommend buying specific products you don't know they already use

You know their routine, so be specific. Don't give generic advice when you can reference what they actually use.`;

    // ── Stream response ────────────────────────────────────────────────────────
    const encoder = new TextEncoder();

    let claudeStream: ReturnType<ReturnType<typeof anthropic>["messages"]["stream"]> | null = null;

    const stream = new ReadableStream({
      async start(controller) {
        // The browser closing the tab mid-stream errors the controller. Once
        // that happens every further enqueue/close throws, and an unguarded
        // throw here becomes an uncaught rejection that floods Sentry. Track
        // closed state and make enqueue/close no-ops after the first failure.
        let closed = false;
        const safeEnqueue = (text: string) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(text));
          } catch {
            closed = true;
          }
        };
        const safeClose = () => {
          if (closed) return;
          closed = true;
          try {
            controller.close();
          } catch {
            /* already closed by client disconnect */
          }
        };

        try {
          claudeStream = anthropic().messages.stream({
            model: MODEL,
            max_tokens: MAX_OUTPUT_TOKENS,
            system: systemPrompt,
            messages: messages.slice(-MAX_RECENT_MESSAGES),
          });

          for await (const chunk of claudeStream) {
            if (closed) break; // client gone — stop pulling from Claude
            if (
              chunk.type === "content_block_delta" &&
              chunk.delta.type === "text_delta"
            ) {
              safeEnqueue(chunk.delta.text);
            }
          }

          safeEnqueue(`\n\n<!--remaining:${remaining}-->`);
        } catch (streamErr) {
          console.error("Chat stream error:", streamErr);
          safeEnqueue("\n\nSorry, something went wrong. Please try again.");
        } finally {
          safeClose();
        }
      },
      cancel() {
        // Client disconnected — stop the upstream Anthropic request so we
        // don't keep paying for tokens nobody will read.
        claudeStream?.abort();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Chat-Remaining": String(remaining),
        "Cache-Control": "no-cache",
      },
    });
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
