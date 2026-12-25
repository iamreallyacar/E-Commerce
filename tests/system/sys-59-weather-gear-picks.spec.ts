import { expect, test } from "@playwright/test";
import { DEMO_STAFF } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("weather-reactive picks update when scrubbing the 48-hour time machine and keep catalogue filters intact", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("weather-bar")).toHaveAttribute("data-hydrated", "true");

  const picks = page.getByTestId("weather-gear-picks");
  await expect(picks).toBeVisible();
  await expect(page.getByTestId("weather-pick-card").first()).toBeVisible();
  await expect(page.getByTestId("weather-pick-reason").first()).not.toBeEmpty();

  const slider = page.getByTestId("weather-time-slider");
  const seenMoods = new Set<string>();
  const seenHeadings = new Set<string>();

  for (let offset = 0; offset < 48; offset += 1) {
    await slider.fill(String(offset));
    await slider.dispatchEvent("input");
    const mood = (await picks.getAttribute("data-weather-picks-mood")) ?? "";
    const heading = (await page.getByTestId("weather-picks-heading").textContent()) ?? "";
    if (mood.length > 0) seenMoods.add(mood);
    if (heading.length > 0) seenHeadings.add(heading);
    if (seenMoods.size >= 3) {
      break;
    }
  }

  expect(seenMoods.size).toBeGreaterThanOrEqual(3);
  expect(seenHeadings.size).toBeGreaterThanOrEqual(2);

  await page.getByLabel("Search").fill("Titanium Mug");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/q=Titanium\+Mug/);
  await expect(page.getByRole("link", { name: /Titanium Mug/ }).first()).toBeVisible();
  await expect(picks).toBeVisible();
});

test("product detail shows weather badges when set and degrades cleanly when unset", async ({ page }) => {
  await page.goto("/products/prod-down-sleeping-bag");
  const badges = page.getByTestId("weather-badges");
  await expect(badges).toBeVisible();
  await expect(badges).toContainText("Cold night");
  await expect(badges).toContainText("Comfort -2°C");

  await page.goto("/products/prod-tent-pole-repair");
  await expect(page.getByRole("heading", { name: "Aluminum Pole Repair Splint" })).toBeVisible();
  await expect(page.getByTestId("weather-badges")).toHaveCount(0);
});

test("staff can edit product weather metadata and changes appear on storefront", async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);
  await page.goto("/staff/products/prod-tent-pole-repair");

  await page.getByRole("checkbox", { name: "Rain" }).check();
  await page.getByRole("checkbox", { name: "Wind" }).check();
  await page.getByLabel("Comfort temperature rating (°C, optional)").fill("-3");
  await page.getByRole("button", { name: "Save product details" }).click();
  await expect(page).toHaveURL(/\/staff\/products$/);

  await page.goto("/products/prod-tent-pole-repair");
  const badges = page.getByTestId("weather-badges");
  await expect(badges).toBeVisible();
  await expect(badges).toContainText("Rain");
  await expect(badges).toContainText("Wind");
  await expect(badges).toContainText("Comfort -3°C");
});

test("weather gear picks fit cleanly at 360px and 1366px with no horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("weather-gear-picks")).toBeVisible();

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    const ok = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(ok, `overflow at ${String(viewport.width)}px`).toBe(true);
  }
});
