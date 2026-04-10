import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test("redirects unauthenticated users to login", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });

  test("login page renders correctly", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Welcome back")).toBeVisible();
    await expect(page.getByText("Continue with Google")).toBeVisible();
    await expect(page.getByPlaceholder("Email")).toBeVisible();
    await expect(page.getByPlaceholder("Password")).toBeVisible();
  });

  test("signup page renders correctly", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByText("Join Glow Routine")).toBeVisible();
    await expect(page.getByPlaceholder("Your name")).toBeVisible();
  });

  test("shows validation on empty login submit", async ({ page }) => {
    await page.goto("/login");
    await page.getByText("Sign in").click();
    // HTML5 validation prevents submission — check required fields
    const emailInput = page.getByPlaceholder("Email");
    await expect(emailInput).toHaveAttribute("required", "");
  });
});
