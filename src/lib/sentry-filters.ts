/**
 * Shared Sentry noise filters, used by both the client and server inits so the
 * two stay in sync. These are non-actionable errors — browser quirks, flaky
 * networks, user-initiated aborts, extensions — that otherwise inflate the
 * error rate and bury real regressions. This is a PWA, so offline and aborted
 * requests are common and expected.
 */
export const IGNORED_ERRORS: (string | RegExp)[] = [
  // Network / connectivity
  "Failed to fetch",
  "NetworkError when attempting to fetch resource",
  "Load failed",
  "TypeError: Load failed",
  "The Internet connection appears to be offline",
  "fetch failed",
  // User-initiated request cancellation (navigating away mid-fetch)
  "AbortError",
  "The user aborted a request",
  "signal is aborted without reason",
  "This operation was aborted",
  // Benign browser quirks
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  "Non-Error promise rejection captured",
];

/** Stack-frame origins outside our first-party code. */
export const DENY_URLS: RegExp[] = [
  /^chrome-extension:\/\//i,
  /^moz-extension:\/\//i,
  /^safari-extension:\/\//i,
  /^safari-web-extension:\/\//i,
];
