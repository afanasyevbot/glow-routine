/** Parses "HH:MM" or "HH:MM:SS" (PostgreSQL time format) → minutes since midnight, or null if malformed. */
export function parseHHMM(s: string | null | undefined): number | null {
  if (!s) return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)/.exec(s);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}
