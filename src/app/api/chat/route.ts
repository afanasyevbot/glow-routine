import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createServerSupabase as createClient } from "@/lib/supabase/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// ── Rate limits ────────────────────────────────────────────────────────────────
// Free tier:    20 messages / day
// Premium tier: 100 messages / day
// Adjust by changing the numbers below.
const FREE_DAILY_LIMIT    = 20;
const PREMIUM_DAILY_LIMIT = 100;

function makeRatelimiter(limit: number) {
  return new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(limit, "1 d"),
    prefix: "glow:chat",
  });
}

// ── Anthropic client ───────────────────────────────────────────────────────────
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Model + caps ───────────────────────────────────────────────────────────────
const MODEL          = "claude-3-5-haiku-20241022";
const MAX_OUTPUT_TOKENS = 400;     // keep responses concise

// ── POST /api/chat ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // ── Rate limiting ──────────────────────────────────────────────────────────
    const profile = await supabase
      .from("profiles")
      .select("tier, skin_type, skin_concerns, display_name")
      .eq("id", user.id)
      .single();

    const tier = profile.data?.tier ?? "free";
    const dailyLimit = tier === "premium" ? PREMIUM_DAILY_LIMIT : FREE_DAILY_LIMIT;
    const ratelimit  = makeRatelimiter(dailyLimit);
    const { success, remaining } = await ratelimit.limit(user.id);

    if (!success) {
      return NextResponse.json(
        { error: `Daily limit reached (${dailyLimit} messages/day). Upgrade to premium for more.` },
        { status: 429 }
      );
    }

    // ── Parse request ──────────────────────────────────────────────────────────
    const { messages }: { messages: { role: "user" | "assistant"; content: string }[] } = await req.json();
    if (!messages?.length) return NextResponse.json({ error: "No messages" }, { status: 400 });

    // ── Fetch user's routine for context ───────────────────────────────────────
    const { data: routineItems } = await supabase
      .from("routine_items")
      .select("name, category, tab, dose, note, started_at, estimated_days")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("tab")
      .order("step_order");

    const skinType     = profile.data?.skin_type ?? "unknown";
    const skinConcerns = (profile.data?.skin_concerns as string[] | null)?.join(", ") ?? "none specified";
    const displayName  = profile.data?.display_name ?? "there";

    // Format routine for system prompt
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

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const claudeStream = anthropic.messages.stream({
            model: MODEL,
            max_tokens: MAX_OUTPUT_TOKENS,
            system: systemPrompt,
            messages: messages.slice(-10), // keep last 10 turns to stay under token limit
          });

          for await (const chunk of claudeStream) {
            if (
              chunk.type === "content_block_delta" &&
              chunk.delta.type === "text_delta"
            ) {
              controller.enqueue(encoder.encode(chunk.delta.text));
            }
          }

          // Send remaining messages count as a footer comment
          controller.enqueue(encoder.encode(`\n\n<!--remaining:${remaining}-->`));
        } catch {
          controller.enqueue(encoder.encode("\n\nSorry, something went wrong. Please try again."));
        } finally {
          controller.close();
        }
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
