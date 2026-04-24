import { describe, it, expect } from "vitest";
import { computeDaySummary } from "@/lib/db/summaries";

describe("computeDaySummary", () => {
  it("computes 0% for no completed items", () => {
    const result = computeDaySummary(5, 0);
    expect(result.completion_pct).toBe(0);
    expect(result.is_perfect_day).toBe(false);
  });

  it("computes 100% for all completed", () => {
    const result = computeDaySummary(5, 5);
    expect(result.completion_pct).toBe(100);
    expect(result.is_perfect_day).toBe(true);
  });

  it("rounds to nearest integer", () => {
    const result = computeDaySummary(3, 1);
    expect(result.completion_pct).toBe(33);
  });

  it("handles zero total items", () => {
    const result = computeDaySummary(0, 0);
    expect(result.completion_pct).toBe(0);
    expect(result.is_perfect_day).toBe(false);
  });
});
