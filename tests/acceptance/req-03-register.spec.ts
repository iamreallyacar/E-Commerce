import { expect, test } from "@playwright/test";
import { logOut, register } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test.fail("REQ-3.1: visitor registers with name, email and password and is logged in", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await expect(page.getByText("Logged in as Jo Lee")).toBeVisible();
});

test.fail("REQ-3.2: registering with an email already in use (ignoring capitals) is refused", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);

  await page.goto("/register");
  await page.getByLabel("Name").fill("Jo Lee");
  await page.getByLabel("Email").fill("JO@example.com");
  await page.getByLabel("Password").fill("kettle-tea-42");
  await page.getByRole("button", { name: "Register" }).click();

  await expect(page.getByText("This email is already in use.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});

test.fail("REQ-3.3: registering with a 7-character password is refused", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Name").fill("Jo Lee");
  await page.getByLabel("Email").fill("jo@example.com");
  await page.getByLabel("Password").fill("kettle4");
  await page.getByRole("button", { name: "Register" }).click();

  await expect(page.getByText("Password needs at least 8 characters.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});

test.fail("REQ-3.4: registering with an invalid email is refused", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Name").fill("Jo Lee");
  await page.getByLabel("Email").fill("jo@");
  await page.getByLabel("Password").fill("kettle-tea-42");
  await page.getByRole("button", { name: "Register" }).click();

  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});

test.fail("REQ-3.5: registering with an empty name is refused", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Name").fill("");
  await page.getByLabel("Email").fill("jo@example.com");
  await page.getByLabel("Password").fill("kettle-tea-42");
  await page.getByRole("button", { name: "Register" }).click();

  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});
