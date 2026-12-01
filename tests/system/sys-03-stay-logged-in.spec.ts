import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER } from "../support/starting-data";
import { advanceStoreTime, resetStoreTime, setStoreTime } from "../support/store-clock";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_MINUTE_MS = 60 * 1000;

test.beforeEach(() => {
  setUpStore();
});

test.afterEach(() => {
  resetStoreTime();
});

test.fail("SYS-3: a login is still active 6 days later in the same browser", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page and 7-day login expiry" } }, async ({ page }) => {
  setStoreTime(new Date());
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);

  advanceStoreTime(6 * ONE_DAY_MS);
  await page.goto("/profile");

  await expect(page.getByText(`Logged in as ${DEMO_CUSTOMER.name}`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
});

test.fail("SYS-3: a login ends 7 days and 1 minute after logging in even if used on day 6", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page and 7-day login expiry" } }, async ({ page }) => {
  setStoreTime(new Date());
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);

  advanceStoreTime(6 * ONE_DAY_MS);
  await page.goto("/");
  await expect(page.getByText(`Logged in as ${DEMO_CUSTOMER.name}`)).toBeVisible();

  advanceStoreTime(ONE_DAY_MS + ONE_MINUTE_MS);
  await page.goto("/profile");

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
});
