import { expect, test } from "@playwright/test";
import { FUNATSU_ADDRESS, TITANIUM_MUG } from "../support/starting-data";
import { addToCart, register } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test.fail("REQ-7.1: profile shows name, email and a note when no address is saved", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/profile");
  await expect(page.getByLabel("Name")).toHaveValue("Jo Lee");
  await expect(page.getByText("jo@example.com")).toBeVisible();
  await expect(page.getByText("No address saved yet.")).toBeVisible();
});

test.fail("REQ-7.2: saving a new name and address persists on later visits and prefills checkout", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/profile");
  await page.getByLabel("Name").fill("Jo Park");
  await page.getByLabel("Postcode").fill(FUNATSU_ADDRESS.postcode);
  await page.getByLabel("Prefecture").selectOption(FUNATSU_ADDRESS.prefecture);
  await page.getByLabel("City").fill(FUNATSU_ADDRESS.city);
  await page.getByLabel("Street address").fill(FUNATSU_ADDRESS.street);
  await page.getByRole("button", { name: "Save" }).click();

  await page.reload();
  await expect(page.getByLabel("Name")).toHaveValue("Jo Park");
  await expect(page.getByText(FUNATSU_ADDRESS.shown)).toBeVisible();

  await addToCart(page, TITANIUM_MUG.name);
  await page.getByRole("button", { name: "Check out" }).click();
  await expect(page.getByLabel("Postcode")).toHaveValue(FUNATSU_ADDRESS.postcode);
  await expect(page.getByLabel("Prefecture")).toHaveValue(FUNATSU_ADDRESS.prefecture);
  await expect(page.getByLabel("City")).toHaveValue(FUNATSU_ADDRESS.city);
  await expect(page.getByLabel("Street address")).toHaveValue(FUNATSU_ADDRESS.street);
});

test.fail("REQ-7.3: changing only the name when no address is saved keeps no saved address", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/profile");
  await page.getByLabel("Name").fill("Jo Park");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByLabel("Name")).toHaveValue("Jo Park");
  await expect(page.getByText("No address saved yet.")).toBeVisible();
});

test.fail("REQ-7.4: empty name or incomplete address saves nothing and tells which entry is missing", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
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

  await page.reload();
  await expect(page.getByLabel("Name")).toHaveValue("Jo Lee");
  await expect(page.getByText("No address saved yet.")).toBeVisible();
});
