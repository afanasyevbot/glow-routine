import { describe, it, expect } from "vitest";
import { mapInsertError } from "@/lib/db/routines";

describe("mapInsertError", () => {
  it("returns a friendly message for unique-violation 23505", () => {
    const err = { code: "23505", message: "duplicate key value violates unique constraint" };
    expect(mapInsertError(err)).toMatch(/already in your/i);
  });
  it("passes other errors through", () => {
    const err = { code: "42703", message: "column does not exist" };
    expect(mapInsertError(err)).toBe("column does not exist");
  });
  it("falls back to generic message when message is missing", () => {
    expect(mapInsertError({})).toBe("Something went wrong.");
  });
});
