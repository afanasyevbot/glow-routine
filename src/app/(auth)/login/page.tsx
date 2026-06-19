"use client";
export const dynamic = "force-dynamic";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Sparkles, MailCheck } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const { signInWithEmail, signInWithGoogle, signInWithApple, sendMagicLink, loading, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await signInWithEmail(email, password);
  };

  const handleMagicLink = async () => {
    if (!email) return;
    const sent = await sendMagicLink(email);
    if (sent) setMagicLinkSent(true);
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 bg-gradient-to-b from-[#fdf5fd] to-[#faf8f6]">
      <div className="w-full max-w-sm">
        {/* Hero */}
        <div className="mb-10 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-glow-gradient shadow-glow animate-float-in">
            <Sparkles size={36} strokeWidth={1.75} className="text-white" aria-hidden />
          </div>
          <h1 className="font-display italic text-[34px] font-semibold tracking-[-0.01em] text-gradient mb-2">
            Glow Routine
          </h1>
          <p className="text-sm text-glow-muted">
            your daily skincare + vitamin tracker
          </p>
        </div>

        {/* Social login */}
        <div className="space-y-3 mb-5">
          <Button onClick={signInWithGoogle} variant="secondary" className="w-full" disabled={loading}>
            Continue with Google
          </Button>
          <Button onClick={signInWithApple} variant="secondary" className="w-full" disabled={loading}>
            Continue with Apple
          </Button>
        </div>

        <div className="flex items-center gap-3 mb-5">
          <div className="h-px flex-1 bg-[#e0c8e0]" />
          <span className="text-xs text-glow-muted">or sign in with email</span>
          <div className="h-px flex-1 bg-[#e0c8e0]" />
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</div>
        )}

        {magicLinkSent ? (
          <div className="flex flex-col items-center rounded-xl bg-glow-success p-4 text-center">
            <MailCheck size={22} className="mb-1.5 text-glow-success-text" aria-hidden />
            <div className="text-sm font-medium text-glow-success-text">Check your email for a login link!</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-3 text-base text-glow-text outline-none focus:border-glow-primary"
              required
              autoComplete="email"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-3 text-base text-glow-text outline-none focus:border-glow-primary"
              required
              autoComplete="current-password"
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        )}

        <button
          onClick={handleMagicLink}
          className="mt-4 w-full text-center text-sm text-glow-primary font-medium"
          disabled={loading || !email}
        >
          Email me a login link
        </button>

        <p className="mt-8 text-center text-sm text-glow-muted">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="text-glow-primary font-semibold">Sign up</Link>
        </p>

        <p className="mt-4 text-center text-[10px] text-glow-muted opacity-60">
          glow from the inside out
        </p>
      </div>
    </div>
  );
}
