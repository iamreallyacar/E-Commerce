import { expect, test } from "@playwright/test";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("campsite pack meters, persistence, variant selector, and add-to-cart work end to end", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/campsite");

  const packMeter = page.getByTestId("campsite-pack-meter");
  await expect(packMeter).toBeVisible();
  await expect(page.getByTestId("campsite-weight-readout")).toContainText("/");
  await expect(page.getByTestId("campsite-volume-readout")).toContainText("/");

  await page.getByTestId("campsite-pack-preset").selectOption("saiko-22");
  await page.getByTestId("add-gear-prod-fuji-dome-tent").click();
  await page.getByTestId("add-gear-prod-fuji-dome-tent").click();
  await page.getByTestId("add-gear-prod-fuji-dome-tent").click();
  await expect(page.getByTestId("campsite-over-capacity-warning")).toBeVisible();
  await expect(page.getByTestId("campsite-over-capacity-warning")).toContainText("Saiko 22L Daypack");

  await page.getByTestId("campsite-pack-preset").selectOption("kei-trunk");
  await expect(page.getByTestId("campsite-over-capacity-warning")).toBeHidden();

  await page.getByTestId("campsite-clear-all").click();
  await page.getByTestId("add-gear-prod-fuji-dome-tent").click();
  await expect(page.getByTestId("selected-variant-select")).toBeVisible();

  await page.evaluate(() => {
    const raw = window.localStorage.getItem("hoshizora:campsite-layout:v1");
    const parsed = raw
      ? (JSON.parse(raw) as { presetId: string; items: Record<string, unknown>[] })
      : { presetId: "kei-trunk", items: [] };
    parsed.items.push({
      instanceId: "stale-item",
      productId: "prod-removed-after-reset",
      zone: "ground",
      x: 0,
      z: 0,
      rotationYDeg: 0,
    });
    window.localStorage.setItem("hoshizora:campsite-layout:v1", JSON.stringify(parsed));
  });

  await page.reload();
  await expect(page.getByTestId("campsite-pruned-notice")).toBeVisible();
  await expect(page.getByTestId("campsite-pruned-notice")).toContainText("1 saved item was removed");
  await expect(page.getByTestId("placed-gear-list").locator("li")).toHaveCount(1);
  await expect(page.getByTestId("campsite-pack-preset")).toHaveValue("kei-trunk");

  await page.getByTestId("add-campsite-to-cart").click();
  await expect(page.getByTestId("campsite-cart-summary")).toBeVisible();
  await expect(page.getByTestId("campsite-cart-summary")).toContainText("Added 1 item to your cart");
  await page.getByTestId("campsite-cart-summary").getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByRole("heading", { name: "Cart", exact: true })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "HCS-TENT-2P-OLV" })).toContainText("Fuji 2-Person Dome Tent");

  await page.goto("/login");
  await page.getByLabel("Email").fill("staff@demo.hoshizora.example");
  await page.getByLabel("Password").fill("campfire-demo-1");
  await page.getByRole("button", { name: /Log in|Sign in/i }).click();
  await expect(page).toHaveURL(/\/staff/);
  await page.goto("/campsite");
  await expect(page.getByTestId("add-campsite-to-cart")).toBeHidden();
  await expect(page.getByTestId("campsite-staff-cart-note")).toBeVisible();

  await page.setViewportSize({ width: 360, height: 740 });
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(mobileOverflow).toBe(false);
});
