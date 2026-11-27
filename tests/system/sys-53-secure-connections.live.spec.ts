import { expect, test } from "@playwright/test";

// Runs only against the deployed store, since https:// and its redirect are Vercel's (Hosting in
// ARCHITECTURE.md).

test("SYS-53: opening the http:// address ends up at the https:// address", async ({ page, baseURL }) => {
  if (baseURL === undefined || !baseURL.startsWith("https://")) {
    throw new Error(`Live tests need E2E_BASE_URL set to the store's https:// address, not ${String(baseURL)}`);
  }
  const httpAddress = baseURL.replace(/^https:/, "http:");
  await page.goto(httpAddress);
  expect(new URL(page.url()).protocol).toBe("https:");
  expect(new URL(page.url()).host).toBe(new URL(baseURL).host);
});
