import { expect, test } from "@playwright/test";
import { advanceStoreTime, resetStoreTime, setStoreTime } from "../support/store-clock";
import { logIn, logOut, register, submitLogin } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

test.beforeEach(() => {
  setUpStore();
});

test.afterEach(() => {
  resetStoreTime();
});

test.fail("REQ-4.1: logging in with email ignoring capitals shows the account name", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration and logout" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  await logIn(page, "Jo@Example.com", "kettle-tea-42");
  await expect(page.getByText("Logged in as Jo Lee")).toBeVisible();
});

test.fail("REQ-4.2: wrong password and unknown email show the same message", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration and logout" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  await page.goto("/login");
  await submitLogin(page, "jo@example.com", "wrong-pass-1");
  await expect(page.getByText("The email or password is wrong.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();

  await submitLogin(page, "nobody@example.com", "kettle-tea-42");
  await expect(page.getByText("The email or password is wrong.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});

test.fail("REQ-4.5: a customer who logged in 6 days ago is still logged in", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page and 7-day login expiry" } }, async ({ page }) => {
  setStoreTime(new Date());
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  advanceStoreTime(6 * ONE_DAY_MS);
  await page.goto("/profile");

  await expect(page.getByText("Logged in as Jo Lee")).toBeVisible();
});

test.fail("REQ-4.6: a customer who logged in 8 days ago is asked to log in again", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page and 7-day login expiry" } }, async ({ page }) => {
  setStoreTime(new Date());
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  advanceStoreTime(8 * ONE_DAY_MS);
  await page.goto("/profile");

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
});
