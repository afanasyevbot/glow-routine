"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Route-segment errors are handled here and never reach global-error,
    // so report them explicitly or they go unseen in Sentry.
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="text-4xl mb-3">😟</div>
      <h2 className="text-lg font-semibold text-glow-text mb-1">Something went wrong</h2>
      <p className="text-sm text-glow-muted mb-4">
        {error.message || "An unexpected error occurred."}
      </p>
      <button
        onClick={reset}
        className="rounded-xl bg-glow-primary px-5 py-2.5 text-sm font-semibold text-white active:opacity-80"
      >
        Try again
      </button>
    </div>
  );
}
