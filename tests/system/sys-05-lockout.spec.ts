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

// Milestone 8 adds the 03:55/04:05 demo reset check once the daily reset exists.
test.fail("SYS-5: 10 failed logins within 15 minutes lock out that email and address, counting down the minutes left", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser, page }) => {
  setStoreTime(new Date());
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  const contextA = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  try {
    const pageA = await contextA.newPage();
    await pageA.goto("/login");
    for (let attempt = 1; attempt <= 9; attempt++) {
      await submitLogin(pageA, "jo@example.com", "wrong-pass-1");
      await expect(pageA.getByText("The email or password is wrong.")).toBeVisible();
    }
    await submitLogin(pageA, "jo@example.com", "wrong-pass-1");
    await expect(pageA.getByText("Too many attempts. Try again in 15 minutes.")).toBeVisible();

    advanceStoreTime(4 * ONE_MINUTE_MS);
    await submitLogin(pageA, "jo@example.com", "kettle-tea-42");
    await expect(pageA.getByText("Too many attempts. Try again in 11 minutes.")).toBeVisible();
  } finally {
    await contextA.close();
  }
});

test.fail("SYS-5: a lockout on one address does not block another address, and ends after 15 minutes and 1 second", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser, page }) => {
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

    advanceStoreTime(15 * ONE_MINUTE_MS + 1000);
    await submitLogin(pageA, "jo@example.com", "kettle-tea-42");
    await expect(pageA.getByText("Logged in as Jo Lee")).toBeVisible();
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

test.fail("SYS-5: a successful login clears the failed-login count", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser, page }) => {
  setStoreTime(new Date());
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  const contextA = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  try {
    const pageA = await contextA.newPage();
    await pageA.goto("/login");
    for (let attempt = 1; attempt <= 9; attempt++) {
      await submitLogin(pageA, "jo@example.com", "wrong-pass-1");
      await expect(pageA.getByText("The email or password is wrong.")).toBeVisible();
    }

    await submitLogin(pageA, "jo@example.com", "kettle-tea-42");
    await expect(pageA.getByText("Logged in as Jo Lee")).toBeVisible();
    await logOut(pageA);

    await pageA.goto("/login");
    await submitLogin(pageA, "jo@example.com", "wrong-pass-1");
    await expect(pageA.getByText("The email or password is wrong.")).toBeVisible();
  } finally {
    await contextA.close();
  }
});

test.fail("SYS-5: failed logins differing only in email capitals count toward the same lockout", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser, page }) => {
  setStoreTime(new Date());
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  const contextA = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  try {
    const pageA = await contextA.newPage();
    await pageA.goto("/login");
    for (let attempt = 1; attempt <= 5; attempt++) {
      await submitLogin(pageA, "Jo@Example.com", "wrong-pass-1");
      await expect(pageA.getByText("The email or password is wrong.")).toBeVisible();
    }
    for (let attempt = 1; attempt <= 4; attempt++) {
      await submitLogin(pageA, "jo@example.com", "wrong-pass-1");
      await expect(pageA.getByText("The email or password is wrong.")).toBeVisible();
    }
    await submitLogin(pageA, "jo@example.com", "wrong-pass-1");
    await expect(pageA.getByText("Too many attempts. Try again in 15 minutes.")).toBeVisible();
  } finally {
    await contextA.close();
  }
});

test.fail("SYS-5: 10 failed logins for an email with no account get the same lockout message", { annotation: { type: "expected to fail", description: "Milestone 2 slice 3 builds password-guessing lockout" } }, async ({ browser }) => {
  setStoreTime(new Date());
  const contextA = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": uniqueTestIp() } });
  try {
    const pageA = await contextA.newPage();
    await pageA.goto("/login");
    for (let attempt = 1; attempt <= 9; attempt++) {
      await submitLogin(pageA, "nobody@example.com", "wrong-pass-1");
      await expect(pageA.getByText("The email or password is wrong.")).toBeVisible();
    }
    await submitLogin(pageA, "nobody@example.com", "wrong-pass-1");
    await expect(pageA.getByText("Too many attempts. Try again in 15 minutes.")).toBeVisible();

    advanceStoreTime(4 * ONE_MINUTE_MS);
    await submitLogin(pageA, "nobody@example.com", "wrong-pass-1");
    await expect(pageA.getByText("Too many attempts. Try again in 11 minutes.")).toBeVisible();
  } finally {
    await contextA.close();
  }
});
