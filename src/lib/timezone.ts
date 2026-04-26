// Single source for browser timezone detection so multiple call sites
// can't drift on the "UTC means unset" convention.

/** Browser's resolved IANA timezone, or null if unavailable / still UTC. */
export function detectBrowserTimezone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz || tz === "UTC") return null;
    return tz;
  } catch {
    return null;
  }
}
