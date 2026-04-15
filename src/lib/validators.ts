import { CATEGORIES, TABS, type Category, type Tab } from "./constants";

// Unicode direction-override and invisible formatting characters. These can
// be used to spoof labels ("evil.com" rendered as "moc.live") or smuggle
// invisible payloads into user-visible fields. Strip them at the boundary.
// Covers: LRM/RLM/ALM, LRE/RLE/PDF, LRO/RLO, LRI/RLI/FSI/PDI, zero-width
// (ZWSP/ZWNJ/ZWJ), zero-width no-break space (BOM), word joiner.
const UNICODE_CONTROL_CHARS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\u2060\uFEFF]/g;

export function sanitizeText(input: string, maxLen?: number): string {
  if (input == null) return "";
  // Remove script and style tags with their content, then strip remaining HTML tags
  let clean = String(input)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(UNICODE_CONTROL_CHARS, "")
    .trim();
  if (maxLen && clean.length > maxLen) {
    clean = clean.slice(0, maxLen);
  }
  return clean;
}

export function validateCategory(cat: string): cat is Category {
  return Object.prototype.hasOwnProperty.call(CATEGORIES, cat);
}

export function validateTab(tab: string): tab is Tab {
  return Object.prototype.hasOwnProperty.call(TABS, tab);
}

type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

interface RoutineItemInput {
  name: string;
  category: string;
  tab: string;
  dose: string;
  note: string;
}

export function validateRoutineItem(
  input: RoutineItemInput
): ValidationResult<RoutineItemInput> {
  // Sanitize without truncation first to check length
  const sanitized = input.name == null ? "" : String(input.name)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<[^>]*>/g, "")
    .trim();

  if (!sanitized || sanitized.length < 1) {
    return { success: false, error: "name is required" };
  }
  if (sanitized.length > 60) {
    return { success: false, error: "name must be 60 characters or less" };
  }
  if (!validateCategory(input.category)) {
    return { success: false, error: "invalid category" };
  }
  if (!validateTab(input.tab)) {
    return { success: false, error: "invalid tab" };
  }

  return {
    success: true,
    data: {
      name: sanitized,
      category: input.category,
      tab: input.tab,
      dose: sanitizeText(input.dose, 60),
      note: sanitizeText(input.note, 80),
    },
  };
}
