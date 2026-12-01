import { expect, test } from "@playwright/test";
import { advanceStoreTime, resetStoreTime, setStoreTime } from "../support/store-clock";
import { logOut, register, submitLogin, uniqueTestIp } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

const ONE_MINUTE_MS = 60 * 1000;

test.beforeEach(() => {
  setUpStore();
});

test.afterEach(() => {
  resetStoreTime();
});

test.fail("REQ-5.2: 10 wrong passwords lock out the connection and show the minutes remaining", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser, page }) => {
  setStoreTime(new Date());
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  const context = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  try {
    const loginPage = await context.newPage();
    await loginPage.goto("/login");
    for (let attempt = 1; attempt <= 10; attempt++) {
      await submitLogin(loginPage, "jo@example.com", "wrong-pass-1");
    }
    await expect(loginPage.getByText("Too many attempts. Try again in 15 minutes.")).toBeVisible();

    advanceStoreTime(4 * ONE_MINUTE_MS);
    await submitLogin(loginPage, "jo@example.com", "kettle-tea-42");
    await expect(loginPage.getByText("Too many attempts. Try again in 11 minutes.")).toBeVisible();
  } finally {
    await context.close();
  }
});

test.fail("REQ-5.3: a lockout on one connection does not block logging in from another connection", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser, page }) => {
  setStoreTime(new Date());
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  const contextA = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  const contextB = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  try {
    const pageA = await contextA.newPage();
    await pageA.goto("/login");
    for (let attempt = 1; attempt <= 10; attempt++) {
      await submitLogin(pageA, "jo@example.com", "wrong-pass-1");
    }
    await expect(pageA.getByText("Too many attempts. Try again in 15 minutes.")).toBeVisible();

    const pageB = await contextB.newPage();
    await pageB.goto("/login");
    await submitLogin(pageB, "jo@example.com", "kettle-tea-42");
    await expect(pageB.getByText("Logged in as Jo Lee")).toBeVisible();
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

test.fail("REQ-5.4: 10 wrong passwords for an unknown email trigger the same lockout", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser }) => {
  setStoreTime(new Date());
  const context = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  try {
    const loginPage = await context.newPage();
    await loginPage.goto("/login");
    for (let attempt = 1; attempt <= 10; attempt++) {
      await submitLogin(loginPage, "nobody@example.com", "wrong-pass-1");
    }
    await expect(loginPage.getByText("Too many attempts. Try again in 15 minutes.")).toBeVisible();
  } finally {
    await context.close();
  }
});
