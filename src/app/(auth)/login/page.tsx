"use client";
export const dynamic = "force-dynamic";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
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
          <div className="text-6xl mb-4 animate-bounce" style={{ animationDuration: "2s" }}>
            ✨
          </div>
          <h1 className="text-[32px] font-bold tracking-[0.2em] text-glow-text mb-2">
            GLOW ROUTINE
          </h1>
          <p className="text-sm text-glow-muted">
            your daily skincare + vitamin tracker
          </p>
          <div className="flex justify-center gap-1.5 mt-3">
            <span className="text-lg">🌸</span>
            <span className="text-lg">🌿</span>
            <span className="text-lg">💜</span>
            <span className="text-lg">🌙</span>
            <span className="text-lg">💫</span>
          </div>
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
          <div className="rounded-xl bg-glow-success p-4 text-center">
            <div className="text-lg mb-1">💌</div>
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
