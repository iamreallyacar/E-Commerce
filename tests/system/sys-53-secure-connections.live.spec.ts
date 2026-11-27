import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER } from "../support/starting-data";
import { logIn } from "../support/store-pages";

// Runs only against the deployed store, since https:// and its redirect are Vercel's (Hosting in
// ARCHITECTURE.md).

function deployedStoreAddress(baseURL: string | undefined): string {
  if (baseURL === undefined || !baseURL.startsWith("https://")) {
    throw new Error(`Live tests need E2E_BASE_URL set to the store's https:// address, not ${String(baseURL)}`);
  }
  return baseURL;
}

test.fail("SYS-53: opening the http:// address ends up at the https:// address", { annotation: { type: "expected to fail", description: "Milestone 1 slice 2 makes the first deploy" } }, async ({ page, baseURL }) => {
  const httpsAddress = deployedStoreAddress(baseURL);
  const httpAddress = httpsAddress.replace(/^https:/, "http:");
  await page.goto(httpAddress);
  expect(new URL(page.url()).protocol).toBe("https:");
  expect(new URL(page.url()).host).toBe(new URL(httpsAddress).host);
});

test.fail("SYS-53: after logging in, every cookie the store set is sent only over https://", { annotation: { type: "expected to fail", description: "Milestone 1 slice 3 builds login" } }, async ({ page, context, baseURL }) => {
  const httpsAddress = deployedStoreAddress(baseURL);
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  // Logging in ends with a page load, so the cookies are read once the store has set one.
  await expect.poll(async () => (await context.cookies(httpsAddress)).length, { message: "the store set no cookie at login" }).toBeGreaterThan(0);
  const storeCookies = await context.cookies(httpsAddress);
  for (const cookie of storeCookies) {
    expect(cookie.secure, `cookie ${cookie.name} isn't marked Secure`).toBe(true);
  }
});
