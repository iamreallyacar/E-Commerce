import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER, DEMO_STAFF } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("customer can view order history page", async ({ page }) => {
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await page.goto("/orders");
  await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
});

test("staff can view overview, products, categories, and orders", async ({ page }) => {
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);

  await page.goto("/staff");
  await expect(page.getByRole("heading", { name: "Staff overview" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Low stock/i })).toBeVisible();

  const staffNav = page.getByRole("navigation", { name: "Staff navigation" });

  await staffNav.getByRole("link", { name: "Products" }).click();
  await expect(page.getByRole("heading", { name: "Manage products" })).toBeVisible();

  await staffNav.getByRole("link", { name: "Categories" }).click();
  await expect(page.getByRole("heading", { name: "Manage categories" })).toBeVisible();

  await staffNav.getByRole("link", { name: "Orders" }).click();
  await expect(page.getByRole("heading", { name: "Manage orders" })).toBeVisible();
});

test("responsive layout has no horizontal scrolling at 360px and 1366px", async ({ page }) => {
  const viewports = [
    { width: 360, height: 800 },
    { width: 1366, height: 768 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const path of ["/", "/cart", "/login", "/register"]) {
      await page.goto(path);
      const noHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(noHorizontalOverflow, `${path} overflowed at ${String(viewport.width)}px`).toBe(true);
    }
  }
});
