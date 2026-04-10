import posthog from "posthog-js";

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return; // Skip in dev if not configured

  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    capture_pageview: true,
    capture_pageleave: true,
  });
  initialized = true;
}

export function trackEvent(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  posthog.capture(event, properties);
}

export function identifyUser(userId: string, traits?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  posthog.identify(userId, traits);
}

// Key events from spec
export const EVENTS = {
  SIGN_UP: "sign_up",
  LOGIN: "login",
  ROUTINE_ITEM_ADDED: "routine_item_added",
  CHECK_IN_COMPLETED: "check_in_completed",
  SELFIE_TAKEN: "selfie_taken",
  STREAK_MILESTONE: "streak_milestone",
  PERFECT_DAY: "perfect_day",
} as const;
