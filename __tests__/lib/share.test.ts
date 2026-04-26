import { describe, it, expect } from "vitest";
import { computeCardLayout, SHARE_CARD_THEME } from "@/lib/share";
import type { RoutineItem } from "@/lib/db/routines";

function item(overrides: Partial<RoutineItem> & Pick<RoutineItem, "tab">): RoutineItem {
  return {
    id: overrides.id ?? "id",
    user_id: "u",
    name: overrides.name ?? "thing",
    category: overrides.category ?? "other",
    tab: overrides.tab,
    dose: overrides.dose ?? null,
    note: overrides.note ?? null,
    step_order: overrides.step_order ?? 0,
    is_active: overrides.is_active ?? true,
    frequency: overrides.frequency ?? "daily",
    created_at: "2026-04-26",
    deleted_at: overrides.deleted_at ?? null,
  } as RoutineItem;
}

describe("computeCardLayout", () => {
  it("returns minimum height for empty items", () => {
    const layout = computeCardLayout([]);
    expect(layout.width).toBe(SHARE_CARD_THEME.width);
    expect(layout.height).toBe(SHARE_CARD_THEME.layout.minH);
    expect(layout.tabGroups).toEqual([]);
  });

  it("filters out inactive items", () => {
    const layout = computeCardLayout([
      item({ tab: "am", is_active: true }),
      item({ tab: "am", is_active: false }),
    ]);
    expect(layout.tabGroups).toHaveLength(1);
    expect(layout.tabGroups[0].items).toHaveLength(1);
  });

  it("groups by tab and drops empty tabs", () => {
    const layout = computeCardLayout([
      item({ tab: "am" }),
      item({ tab: "pm" }),
      item({ tab: "pm" }),
    ]);
    expect(layout.tabGroups.map((g) => g.tab)).toEqual(["am", "pm"]);
    expect(layout.tabGroups[1].items).toHaveLength(2);
  });

  it("computes deterministic height — snapshot guard against design drift", () => {
    const items = [
      item({ id: "1", tab: "am" }),
      item({ id: "2", tab: "am" }),
      item({ id: "3", tab: "pm" }),
    ];
    const layout = computeCardLayout(items);
    expect({
      width: layout.width,
      height: layout.height,
      groupCounts: layout.tabGroups.map((g) => ({ tab: g.tab, count: g.items.length })),
    }).toMatchInlineSnapshot(`
      {
        "groupCounts": [
          {
            "count": 2,
            "tab": "am",
          },
          {
            "count": 1,
            "tab": "pm",
          },
        ],
        "height": 1400,
        "width": 1080,
      }
    `);
  });

  it("grows past minimum when content exceeds it", () => {
    const many = Array.from({ length: 30 }, (_, i) => item({ id: `i${i}`, tab: "am" }));
    const layout = computeCardLayout(many);
    expect(layout.height).toBeGreaterThan(SHARE_CARD_THEME.layout.minH);
  });
});
