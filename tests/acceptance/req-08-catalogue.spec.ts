import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("REQ-8.1: catalogue browses 20 products per page with pagination and marks out-of-stock products", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main ul li")).toHaveCount(20);
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  await expect(page.getByText("Out of stock").first()).toBeVisible();

  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await expect(page.locator("main ul li")).toHaveCount(12);
});

test("REQ-8.2: case-insensitive product name search with empty-state message", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search").fill("TITANIUM");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/q=TITANIUM/);
  await expect(page.getByRole("link", { name: /Titanium Mug/ })).toBeVisible();

  await page.getByLabel("Search").fill("no-such-camp-item-xyz");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("No products match your search.")).toBeVisible();
});

test("REQ-8.3: filter by category and price range, sort, and preserve parameters across pages", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Sort by").selectOption("price-asc");
  await page.getByLabel("Min price (¥)").fill("1000");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/minPrice=1000/);
  await expect(page).toHaveURL(/sort=price-asc/);

  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/minPrice=1000/);
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect(page).toHaveURL(/page=2/);

  await page.getByLabel("Category").selectOption("cat-cooking");
  await page.getByLabel("Max price (¥)").fill("3000");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/category=cat-cooking/);
  await expect(page.getByRole("link", { name: /Titanium Mug/ })).toBeVisible();

  await page.getByRole("link", { name: "Clear" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByLabel("Category")).toHaveValue("");
  await expect(page.getByLabel("Sort by")).toHaveValue("newest");
  await expect(page.getByLabel("Min price (¥)")).toHaveValue("");
  await expect(page.getByLabel("Max price (¥)")).toHaveValue("");
});

test("REQ-8.4: product detail page shows all pictures or no picture available, and disables add-to-cart when out of stock", async ({ page }) => {
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);

  await page.goto("/products/prod-fuji-dome-tent");
  await expect(page.locator("article img")).toHaveCount(2);

  await page.goto("/products/prod-tent-pole-repair");
  await expect(page.getByText("No picture available")).toBeVisible();

  await page.goto("/products/prod-titanium-kettle");
  await expect(page.getByText("Out of stock")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to cart" })).toBeDisabled();

  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await expect(page.getByRole("button", { name: "Add to cart" })).toBeEnabled();
});

test("REQ-8.5: category list and per-category product view", async ({ page }) => {
  await page.goto("/categories");
  await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible();
  await expect(page.locator("main ul li")).toHaveCount(5);

  await page.getByRole("link", { name: /Cooking/ }).click();
  await expect(page).toHaveURL(/\/categories\/cat-cooking$/);
  await expect(page.getByRole("heading", { name: "Cooking" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Titanium Mug/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Fuji 2-Person Dome Tent/ })).toHaveCount(0);
});
