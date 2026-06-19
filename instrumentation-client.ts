import * as Sentry from "@sentry/nextjs";

// Errors that are non-actionable noise: they come from browsers, extensions,
// flaky networks, or user-initiated aborts — not from our code. Reporting them
// inflates the Sentry error rate and buries real regressions. This is a PWA,
// so offline/aborted requests are common and expected.
const IGNORED_ERRORS = [
  // Network / connectivity
  "Failed to fetch",
  "NetworkError when attempting to fetch resource",
  "Load failed",
  "TypeError: Load failed",
  "The Internet connection appears to be offline",
  // User-initiated request cancellation (navigating away mid-fetch)
  "AbortError",
  "The user aborted a request",
  "signal is aborted without reason",
  // Benign browser quirks
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  "Non-Error promise rejection captured",
];

// Errors originating outside our first-party code (browser extensions, injected
// scripts) should never count against the app.
const DENY_URLS = [
  /^chrome-extension:\/\//i,
  /^moz-extension:\/\//i,
  /^safari-extension:\/\//i,
  /^safari-web-extension:\/\//i,
];

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  ignoreErrors: IGNORED_ERRORS,
  denyUrls: DENY_URLS,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
