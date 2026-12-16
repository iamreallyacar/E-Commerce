import { expect, test } from "@playwright/test";
import { DEMO_STAFF } from "../support/starting-data";
import { logIn, logOut, register, submitLogin } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("SYS-2: logging in with capitals in the email logs the customer in", async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  await logIn(page, "Jo@Example.com", "kettle-tea-42");
  await expect(page.getByText("Logged in as Jo Lee")).toBeVisible();
});

test("SYS-2: wrong password, unknown email and badly formed email all show the same refusal", async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  await page.goto("/login");
  await submitLogin(page, "jo@example.com", "wrong-pass-1");
  await expect(page.getByText("The email or password is wrong.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();

  await submitLogin(page, "nobody@example.com", "kettle-tea-42");
  await expect(page.getByText("The email or password is wrong.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();

  await submitLogin(page, "jo@", "kettle-tea-42");
  await expect(page.getByText("The email or password is wrong.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});

test("SYS-2: logging in with the starting staff account opens the staff overview", async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);

  await expect(page).toHaveURL(/\/staff$/);
  await expect(page.getByText("You don't have access to this page.")).toHaveCount(0);
});
