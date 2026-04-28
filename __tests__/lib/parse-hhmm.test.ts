import { describe, it, expect } from "vitest";
import { parseHHMM } from "@/lib/parse-hhmm";

describe("parseHHMM", () => {
  it("parses HH:MM format", () => {
    expect(parseHHMM("18:00")).toBe(1080);
    expect(parseHHMM("06:30")).toBe(390);
    expect(parseHHMM("00:00")).toBe(0);
    expect(parseHHMM("23:59")).toBe(1439);
  });

  it("parses HH:MM:SS format from PostgreSQL", () => {
    expect(parseHHMM("18:00:00")).toBe(1080);
    expect(parseHHMM("06:30:45")).toBe(390);
    expect(parseHHMM("20:00:00")).toBe(1200);
  });

  it("returns null for invalid input", () => {
    expect(parseHHMM(null)).toBeNull();
    expect(parseHHMM(undefined)).toBeNull();
    expect(parseHHMM("")).toBeNull();
    expect(parseHHMM("25:00")).toBeNull();
    expect(parseHHMM("8:00")).toBeNull();
  });
});
