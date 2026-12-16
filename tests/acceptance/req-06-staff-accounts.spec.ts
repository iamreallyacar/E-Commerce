import { expect, test } from "@playwright/test";
import { DEMO_STAFF, TITANIUM_MUG } from "../support/starting-data";
import { logIn, register } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("REQ-6.1: registering creates a customer account that cannot use staff tools", async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/staff");
  await expect(page.getByText("You don't have access to this page.")).toBeVisible();
});

test("REQ-6.2: a logged-in customer opening a staff page is refused and sees no staff information", async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");

  await page.goto("/staff");
  await expect(page.getByText("You don't have access to this page.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Staff overview" })).toHaveCount(0);
});

test("REQ-6.3: the starting staff account can log in and open the staff tools", async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);

  await expect(page).toHaveURL(/\/staff$/);
  await expect(page.getByText("You don't have access to this page.")).toHaveCount(0);
});

test("REQ-6.4: a logged-in staff member has no add-to-cart, cart, checkout or profile", async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);

  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Cart" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Profile" })).toHaveCount(0);

  for (const path of ["/cart", "/checkout", "/profile"]) {
    await page.goto(path);
    await expect(page.getByText("This page is for customer accounts.")).toBeVisible();
  }
});
