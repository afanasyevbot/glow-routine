import { describe, it, expect } from "vitest";
import { calculateStreak, computeDaySummary } from "@/lib/db/summaries";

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

describe("calculateStreak", () => {
  it("returns 0 for no summaries", () => {
    expect(calculateStreak([])).toBe(0);
  });

  it("counts consecutive perfect days", () => {
    const summaries = [
      { date: "2026-04-10", is_perfect_day: true },
      { date: "2026-04-09", is_perfect_day: true },
      { date: "2026-04-08", is_perfect_day: true },
      { date: "2026-04-07", is_perfect_day: false },
    ];
    expect(calculateStreak(summaries)).toBe(3);
  });

  it("breaks on first non-perfect day", () => {
    const summaries = [
      { date: "2026-04-10", is_perfect_day: true },
      { date: "2026-04-09", is_perfect_day: false },
      { date: "2026-04-08", is_perfect_day: true },
    ];
    expect(calculateStreak(summaries)).toBe(1);
  });

  it("returns 0 if today is not perfect", () => {
    const summaries = [
      { date: "2026-04-10", is_perfect_day: false },
      { date: "2026-04-09", is_perfect_day: true },
    ];
    expect(calculateStreak(summaries)).toBe(0);
  });

  it("breaks on date gap even if both days are perfect", () => {
    const summaries = [
      { date: "2026-04-10", is_perfect_day: true },
      { date: "2026-04-08", is_perfect_day: true }, // gap: April 9 missing
    ];
    expect(calculateStreak(summaries)).toBe(1);
  });

  it("handles month boundaries", () => {
    const summaries = [
      { date: "2026-05-01", is_perfect_day: true },
      { date: "2026-04-30", is_perfect_day: true },
      { date: "2026-04-29", is_perfect_day: true },
    ];
    expect(calculateStreak(summaries)).toBe(3);
  });
});
