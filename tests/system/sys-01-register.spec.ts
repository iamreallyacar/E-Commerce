import { expect, test } from "@playwright/test";
import { logOut, register } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test.fail("SYS-1: registering creates a customer account, logs the visitor in, and refuses the staff overview", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/staff");
  await expect(page.getByText("You don't have access to this page.")).toBeVisible();
});

test.fail("SYS-1: registering with an email already in use (ignoring capitals) is refused", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  await page.goto("/register");
  await page.getByLabel("Name").fill("Other Person");
  await page.getByLabel("Email").fill("JO@example.com");
  await page.getByLabel("Password").fill("another-pass-9");
  await page.getByRole("button", { name: "Register" }).click();

  await expect(page.getByText("This email is already in use.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});

test.fail("SYS-1: registering with a short password, invalid email or empty name shows each SYS-40 message and creates no account", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Name").fill("Jo Lee");
  await page.getByLabel("Email").fill("jo@example.com");
  await page.getByLabel("Password").fill("kettle4");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText("Password needs at least 8 characters.")).toBeVisible();

  await page.getByLabel("Email").fill("jo@");
  await page.getByLabel("Password").fill("kettle-tea-42");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();

  await page.getByLabel("Name").fill("");
  await page.getByLabel("Email").fill("jo@example.com");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();

  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});
