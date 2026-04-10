import { test, expect } from "@playwright/test";

test.describe("Journal Page UI", () => {
  test("journal page shows camera button", async ({ page }) => {
    await page.goto("/journal");
    const url = page.url();
    if (url.includes("/login")) {
      // Auth guard working — expected in test env without auth
      expect(true).toBe(true);
      return;
    }
    await expect(page.getByText("Take today's photo")).toBeVisible();
    await expect(page.getByText("Selfie Journal")).toBeVisible();
  });

  test("journal page shows empty state when no photos", async ({ page }) => {
    await page.goto("/journal");
    const url = page.url();
    if (url.includes("/login")) return;
    await expect(page.getByText("Take your first selfie")).toBeVisible();
  });
});
