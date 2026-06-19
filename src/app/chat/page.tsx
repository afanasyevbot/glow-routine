"use client";
import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Can I use retinol and vitamin C together?",
  "What order should I apply my products?",
  "Is my SPF strong enough for daily use?",
  "Why is my skin still dry after moisturizing?",
];

export default function ChatPage() {
  const [messages, setMessages]   = useState<Message[]>([]);
  const [input, setInput]         = useState("");
  const [loading, setLoading]     = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLTextAreaElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: Message = { role: "user", content: trimmed };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    // Placeholder for streaming assistant reply
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (res.status === 429) {
        const { error: errMsg } = await res.json();
        setMessages((prev) => prev.slice(0, -1)); // remove empty assistant msg
        setError(errMsg);
        setRemaining(0);
        setLoading(false);
        return;
      }

      if (!res.ok || !res.body) throw new Error("Request failed");

      const rem = res.headers.get("X-Chat-Remaining");
      if (rem) setRemaining(parseInt(rem));

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        // Strip the trailing remaining comment if present
        const cleaned = chunk.replace(/\n\n<!--remaining:\d+-->/, "");
        assistantText += cleaned;
        setMessages((prev) => [
          ...prev.slice(0, -1),
          { role: "assistant", content: assistantText },
        ]);
      }
    } catch {
      setMessages((prev) => prev.slice(0, -1));
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-glow-bg">
      {/* Header */}
      <div className="shrink-0 px-4 pt-4 pb-3 border-b border-glow-border bg-white/70 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-glow-primary-bg text-lg">
            ✨
          </div>
          <div>
            <div className="text-sm font-semibold text-glow-text">Skin Advisor</div>
            <div className="text-xs text-glow-muted">Knows your routine · Honest answers</div>
          </div>
          {remaining !== null && (
            <div className="ml-auto text-[11px] text-glow-muted">
              {remaining} msgs left today
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 scrollbar-none">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-glow-muted text-center">
              Ask me anything about your skincare routine, ingredients, or products.
            </p>
            <div className="grid grid-cols-1 gap-2 mt-4">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-card border border-glow-border/70 bg-white shadow-soft px-4 py-3 text-left text-xs text-glow-text active:bg-glow-primary-bg active:scale-[0.98] transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`mb-3 flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-glow-primary-bg text-sm">
                ✨
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-glow-gradient text-white rounded-br-sm shadow-soft"
                  : "bg-white border border-glow-border/70 text-glow-text rounded-bl-sm shadow-soft"
              }`}
            >
              {msg.content || (
                <span className="inline-flex gap-1">
                  <span className="animate-bounce">·</span>
                  <span className="animate-bounce [animation-delay:0.1s]">·</span>
                  <span className="animate-bounce [animation-delay:0.2s]">·</span>
                </span>
              )}
            </div>
          </div>
        ))}

        {error && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-glow-border bg-white/70 px-3 py-3 backdrop-blur">
        <div className="flex items-end gap-2 rounded-2xl border border-glow-border bg-glow-bg px-3 py-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your routine…"
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm text-glow-text placeholder:text-glow-muted outline-none max-h-32"
            style={{ lineHeight: "1.5" }}
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || loading}
            className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-glow-gradient text-white shadow-glow disabled:opacity-40 disabled:shadow-none active:scale-95 transition"
            aria-label="Send"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-glow-muted">
          Not a substitute for dermatologist advice
        </p>
      </div>
    </div>
  );
}
