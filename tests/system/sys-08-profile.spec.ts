import { expect, test } from "@playwright/test";
import { FUNATSU_ADDRESS, TITANIUM_MUG } from "../support/starting-data";
import { addToCart, logIn, logOut, register } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test.fail("SYS-8: profile shows name, read-only email and no saved address", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/profile");
  await expect(page.getByLabel("Name")).toHaveValue("Jo Lee");
  await expect(page.getByText("jo@example.com")).toBeVisible();
  await expect(page.getByText("No address saved yet.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveCount(0);
});

test.fail("SYS-8: saving name and address persists across logins and prefills checkout", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/profile");
  await page.getByLabel("Name").fill("Jo Park");
  await page.getByLabel("Postcode").fill(FUNATSU_ADDRESS.postcode);
  await page.getByLabel("Prefecture").selectOption(FUNATSU_ADDRESS.prefecture);
  await page.getByLabel("City").fill(FUNATSU_ADDRESS.city);
  await page.getByLabel("Street address").fill(FUNATSU_ADDRESS.street);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(FUNATSU_ADDRESS.shown)).toBeVisible();

  await logOut(page);
  await logIn(page, "jo@example.com", "kettle-tea-42");
  await page.goto("/profile");
  await expect(page.getByLabel("Name")).toHaveValue("Jo Park");
  await expect(page.getByText(FUNATSU_ADDRESS.shown)).toBeVisible();

  await addToCart(page, TITANIUM_MUG.name);
  await page.getByRole("button", { name: "Check out" }).click();
  await expect(page.getByLabel("Postcode")).toHaveValue(FUNATSU_ADDRESS.postcode);
  await expect(page.getByLabel("Prefecture")).toHaveValue(FUNATSU_ADDRESS.prefecture);
  await expect(page.getByLabel("City")).toHaveValue(FUNATSU_ADDRESS.city);
  await expect(page.getByLabel("Street address")).toHaveValue(FUNATSU_ADDRESS.street);
});

test.fail("SYS-8: saving only the name keeps no saved address", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/profile");
  await page.getByLabel("Name").fill("Jo Park");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByLabel("Name")).toHaveValue("Jo Park");
  await expect(page.getByText("No address saved yet.")).toBeVisible();
});

test.fail("SYS-8: empty name or incomplete address saves nothing and shows SYS-40 messages", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/profile");
  await page.getByLabel("Name").fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Name")).toHaveValue("Jo Lee");

  await page.getByLabel("Name").fill("Jo Park");
  await page.getByLabel("Postcode").fill(FUNATSU_ADDRESS.postcode);
  await page.getByLabel("Prefecture").selectOption(FUNATSU_ADDRESS.prefecture);
  await page.getByLabel("City").fill("");
  await page.getByLabel("Street address").fill(FUNATSU_ADDRESS.street);
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByText("Enter a city.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Jo Park");

  await page.reload();
  await expect(page.getByLabel("Name")).toHaveValue("Jo Lee");
  await expect(page.getByText("No address saved yet.")).toBeVisible();
});
