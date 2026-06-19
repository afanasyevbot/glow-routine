import * as Sentry from "@sentry/nextjs";
import { IGNORED_ERRORS, DENY_URLS } from "./src/lib/sentry-filters";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  ignoreErrors: IGNORED_ERRORS,
  denyUrls: DENY_URLS,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
