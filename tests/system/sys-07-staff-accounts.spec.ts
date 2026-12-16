import { expect, test } from "@playwright/test";
import { DEMO_STAFF, TITANIUM_MUG } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

// Milestone 7 extends this check to every staff page once they exist.
test.fail("SYS-7: the staff overview offers no way to create a staff account or change an account's role", { annotation: { type: "expected to fail", description: "Milestone 2 slice 1 builds the demo staff account and empty staff overview" } }, async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/staff$/);

  await expect(page.getByRole("button", { name: /staff|role/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /staff|role/i })).toHaveCount(0);
  await expect(page.getByLabel(/role/i)).toHaveCount(0);
});

test.fail("SYS-7: staff accounts cannot shop and are refused on customer-only pages", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);

  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await expect(page.getByRole("heading", { name: TITANIUM_MUG.name })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
  await expect(page.getByLabel("Quantity")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Cart" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Check out" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Profile" })).toHaveCount(0);

  for (const path of ["/cart", "/checkout", "/profile"]) {
    await page.goto(path);
    await expect(page.getByText("This page is for customer accounts.")).toBeVisible();
  }
});
