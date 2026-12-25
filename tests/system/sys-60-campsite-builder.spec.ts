import { expect, test } from "@playwright/test";

test("campsite builder loads, supports placing/editing gear, lighting modes, and responsive layout", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/");
  await page.getByRole("link", { name: "Campsite 3D" }).click();
  await expect(page).toHaveURL(/\/campsite$/);
  await expect(page.getByRole("heading", { name: "Lakeside Campsite Builder" })).toBeVisible();

  const hasCanvas = await page.getByTestId("campsite-canvas-container").isVisible();
  const hasFallback = await page.getByTestId("campsite-webgl-fallback").isVisible();
  expect(hasCanvas || hasFallback).toBe(true);

  const placedList = page.getByTestId("placed-gear-list");
  await expect(placedList.locator("li")).toHaveCount(6);

  await page.getByTestId("starter-layout-stargazing").click();
  await expect(placedList.locator("li")).toHaveCount(7);

  await page.getByTestId("lighting-mode-night").click();
  await expect(page.getByTestId("campsite-lighting-status")).toContainText("Gear lights on");
  await page.getByTestId("lighting-mode-day").click();
  await expect(page.getByTestId("campsite-lighting-status")).toContainText("Clear day");

  await page.getByTestId("campsite-clear-all").click();
  await expect(page.getByText("Your campsite is empty.")).toBeVisible();
  await page.getByTestId("add-gear-prod-titanium-mug").click();
  await expect(placedList.locator("li")).toHaveCount(1);
  await expect(page.getByTestId("campsite-selected-panel")).toContainText("Titanium Mug");
  await page.getByTestId("selected-remove-btn").click();
  await expect(page.getByText("Your campsite is empty.")).toBeVisible();

  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(desktopOverflow).toBe(false);

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/campsite?add=prod-led-lantern");
  await expect(page.getByTestId("campsite-selected-panel")).toContainText("Warm-Glow Rechargeable Lantern");
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(mobileOverflow).toBe(false);

  await page.goto("/products/prod-led-lantern");
  await expect(page.getByTestId("product-gear-specs")).toBeVisible();
  await expect(page.getByTestId("product-gear-specs")).toContainText("280 g");
  await expect(page.getByTestId("product-gear-specs")).toContainText("680 mL");
  await expect(page.getByRole("link", { name: /Preview in 3D campsite/i })).toBeVisible();
});
