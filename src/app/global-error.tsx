"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Top-level error boundary for the App Router. Without this file, React
 * rendering errors (including hydration failures) are NOT reported to Sentry —
 * the @sentry/nextjs build warns about exactly this. global-error replaces the
 * root layout when it fires, so it must render its own <html>/<body>.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-glow-bg font-sans antialiased">
        <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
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
      </body>
    </html>
  );
}
