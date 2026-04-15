import { CATEGORIES, TABS, type Category, type Tab } from "./constants";

export function sanitizeText(input: string, maxLen?: number): string {
  if (input == null) return "";
  // Remove script and style tags with their content, then strip remaining HTML tags
  let clean = String(input)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<[^>]*>/g, "")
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
