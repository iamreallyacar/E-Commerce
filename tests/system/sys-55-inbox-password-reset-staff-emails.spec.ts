import { expect, test } from "@playwright/test";
import { DEMO_STAFF } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("customer can reset password via Demo Inbox and staff can inspect outbox emails", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Name").fill("Aoi Nakamura");
  await page.getByLabel("Email").fill("aoi@example.com");
  await page.getByLabel("Password").fill("camping-old-1");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText("Logged in as Aoi Nakamura")).toBeVisible();

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("aoi@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("If an eligible customer account exists");

  await page.goto("/demo/inbox");
  await page.getByLabel("Filter by recipient email").fill("aoi@example.com");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page.getByText("Reset your password — Hoshizora Camp Supply")).toBeVisible();

  await page.getByRole("link", { name: "Reset password" }).click();
  await expect(page.getByRole("heading", { name: "Reset password" })).toBeVisible();

  await page.getByLabel("New password").fill("short");
  await page.getByRole("button", { name: "Reset password" }).click();
  await expect(page.getByText("Use a password of at least 8 characters.")).toBeVisible();

  await page.getByLabel("New password").fill("camping-new-2");
  await page.getByRole("button", { name: "Reset password" }).click();
  await expect(page.getByRole("status")).toContainText("Your password has been updated");

  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login/);

  await logIn(page, "aoi@example.com", "camping-new-2");
  await expect(page.getByText("Logged in as Aoi Nakamura")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);
  await page.goto("/staff/emails");
  await expect(page.getByRole("heading", { name: "Email Outbox" })).toBeVisible();
  await expect(page.getByText("aoi@example.com")).toBeVisible();
});

test("demo inbox and forgot password pages have no horizontal overflow at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/demo/inbox", "/forgot-password"]) {
    await page.goto(path);
    const noHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(noHorizontalOverflow, `${path} overflowed at 360px`).toBe(true);
  }
});
