import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER, DEMO_STAFF, TITANIUM_MUG } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("REQ-9.1: visitor can add, merge duplicate lines, update quantity with validation, and remove items", async ({ page }) => {
  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page).toHaveURL("/cart");
  await expect(page.getByRole("heading", { name: "Cart" })).toBeVisible();
  await expect(page.locator("main li").getByText(TITANIUM_MUG.name, { exact: true })).toBeVisible();
  await expect(page.getByText("¥2,400 × 1")).toBeVisible();

  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page).toHaveURL("/cart");
  await expect(page.getByText("¥2,400 × 2")).toBeVisible();
  await expect(page.getByText("Subtotal ¥4,800")).toBeVisible();

  const qtyInput = page.getByLabel(`Quantity for ${TITANIUM_MUG.name}`);
  await qtyInput.fill("0");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("whole number of at least 1");

  await qtyInput.fill("3");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByText("¥2,400 × 3")).toBeVisible();
  await expect(page.getByText("Subtotal ¥7,200")).toBeVisible();

  await qtyInput.fill(String(TITANIUM_MUG.stock + 5));
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(`Only ${String(TITANIUM_MUG.stock)} available.`);

  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
});

test("REQ-9.2: visitor cart persists across visits, merges into account cart on login, and clears browser cart on logout", async ({
  page,
}) => {
  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page).toHaveURL("/cart");
  await page.reload();
  await expect(page.getByText("¥2,400 × 1")).toBeVisible();

  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await page.goto("/cart");
  await expect(page.getByText("¥2,400 × 1")).toBeVisible();

  await page.getByLabel(`Quantity for ${TITANIUM_MUG.name}`).fill("2");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByText("¥2,400 × 2")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await page.goto("/cart");
  await expect(page.getByText("Your cart is empty.")).toBeVisible();

  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await page.goto("/cart");
  await expect(page.getByText("¥2,400 × 2")).toBeVisible();
});

test("REQ-9.3: staff login empties visitor cart", async ({ page }) => {
  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByText("¥2,400 × 1")).toBeVisible();

  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/cart");
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
});

test("REQ-9.4: tampered visitor cart cookie price is ignored and store price is shown", async ({ page, context }) => {
  await page.goto("/");
  await context.addCookies([
    {
      name: "hcs_visitor_cart",
      value: JSON.stringify([{ variantId: TITANIUM_MUG.id, quantity: 2, price: 1 }]),
      url: page.url(),
    },
  ]);
  await page.goto("/cart");
  await expect(page.getByText("¥2,400 × 2")).toBeVisible();
  await expect(page.getByText("Subtotal ¥4,800")).toBeVisible();
});
