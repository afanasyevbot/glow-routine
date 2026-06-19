import * as Sentry from "@sentry/nextjs";
import { IGNORED_ERRORS } from "./src/lib/sentry-filters";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Validate required server env early, but never let a missing var throw
    // out of register() — that aborts instrumentation (and Sentry itself)
    // before anything can report it. Capture and continue; the route-level
    // serverEnv() calls still fail loudly where it actually matters.
    try {
      const { serverEnv } = await import("./src/lib/env");
      serverEnv();
    } catch (err) {
      console.error("[instrumentation] server env validation failed:", err);
    }
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      tracesSampleRate: 0.1,
      enabled: !!process.env.SENTRY_DSN,
      ignoreErrors: IGNORED_ERRORS,
    });
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      tracesSampleRate: 0.1,
      enabled: !!process.env.SENTRY_DSN,
      ignoreErrors: IGNORED_ERRORS,
    });
  }
}

export const onRequestError = Sentry.captureRequestError;
