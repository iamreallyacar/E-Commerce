import { expect, test } from "@playwright/test";
import { DEMO_STAFF } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("weather time machine shows Lake Kawaguchi conditions, cycles moods, and resets to Live", async ({ page }) => {
  await page.goto("/");

  const bar = page.getByTestId("weather-bar");
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByTestId("weather-temp")).toContainText("°C");
  await expect(page.getByTestId("weather-summary")).not.toBeEmpty();
  await expect(page.getByTestId("weather-moon")).toContainText("%");
  await expect(page.getByTestId("weather-jst-hour")).toContainText("JST");

  const slider = page.getByTestId("weather-time-slider");
  const seenMoods = new Set<string>();

  for (let offset = 0; offset < 48; offset += 1) {
    await slider.fill(String(offset));
    await slider.dispatchEvent("input");
    const mood = await page.evaluate(() => document.documentElement.dataset.weatherMood ?? "");
    seenMoods.add(mood);
    if (seenMoods.size === 4) {
      break;
    }
  }

  expect(seenMoods.has("clear-day")).toBe(true);
  expect(seenMoods.has("rain")).toBe(true);
  expect(seenMoods.has("dusk")).toBe(true);
  expect(seenMoods.has("starlit-night")).toBe(true);

  await slider.fill("15");
  await slider.dispatchEvent("input");
  const scrubbedOffset = await page.getByTestId("weather-offset-label").textContent();
  expect(scrubbedOffset).toBe("+15h");
  await expect(page.getByTestId("weather-ambient")).toBeVisible();

  await page.getByRole("link", { name: "Categories" }).click();
  await expect(page).toHaveURL(/\/categories/);
  await expect(page.getByTestId("weather-offset-label")).toHaveText("+15h");

  await page.reload();
  await expect(page.getByTestId("weather-bar")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByTestId("weather-offset-label")).toHaveText("+15h");

  await page.getByTestId("weather-reset-live").click();
  await expect(page.getByTestId("weather-offset-label")).toHaveText("Live");
});

test("weather bar stays hidden on staff pages and preserves clear-day mood", async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);
  await page.goto("/staff");
  await expect(page.getByTestId("weather-bar")).toHaveCount(0);
  const mood = await page.evaluate(() => document.documentElement.dataset.weatherMood);
  expect(mood).toBe("clear-day");
});

test("weather bar and moods have no horizontal overflow at 360px and 1366px", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("weather-bar")).toHaveAttribute("data-hydrated", "true");
  const slider = page.getByTestId("weather-time-slider");

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    for (const offset of [0, 15]) {
      await slider.fill(String(offset));
      await slider.dispatchEvent("input");
      const ok = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(ok, `overflow at ${String(viewport.width)}px with offset ${String(offset)}`).toBe(true);
    }
  }
});
