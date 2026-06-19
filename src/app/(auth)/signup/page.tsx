"use client";
export const dynamic = "force-dynamic";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Sparkles } from "lucide-react";
import Link from "next/link";

export default function SignupPage() {
  const { signUpWithEmail, signInWithGoogle, signInWithApple, loading, error } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await signUpWithEmail(email, password, name);
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-glow-gradient shadow-glow animate-float-in">
            <Sparkles size={30} strokeWidth={1.75} className="text-white" aria-hidden />
          </div>
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.01em] text-glow-text">Join Glow Routine</h1>
          <p className="mt-1 text-sm text-glow-muted">Start tracking your skincare journey</p>
        </div>

        <div className="space-y-3 mb-6">
          <Button onClick={signInWithGoogle} variant="secondary" className="w-full" disabled={loading}>
            Continue with Google
          </Button>
          <Button onClick={signInWithApple} variant="secondary" className="w-full" disabled={loading}>
            Continue with Apple
          </Button>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-glow-border-strong" />
          <span className="text-xs text-glow-muted">or</span>
          <div className="h-px flex-1 bg-glow-border-strong" />
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-3 text-base text-glow-text outline-none focus:border-glow-primary"
            required
            autoComplete="name"
          />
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
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-3 text-base text-glow-text outline-none focus:border-glow-primary"
            required
            autoComplete="new-password"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-glow-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-glow-primary font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
