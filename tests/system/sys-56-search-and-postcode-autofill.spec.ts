import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";
import { logIn } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("SYS-56: full-text/fuzzy search by SKU and typo works with filters and sort", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Search").fill("HCS-TENT-2P");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("link", { name: /Fuji 2-Person Dome Tent/ })).toBeVisible();

  await page.getByLabel("Search").fill("Titnium");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("link", { name: /Titanium Mug/ })).toBeVisible();

  await page.getByLabel("Category").selectOption("cat-cooking");
  await page.getByLabel("Sort by").selectOption("price-asc");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/q=Titnium/);
  await expect(page).toHaveURL(/category=cat-cooking/);
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect(page.getByRole("link", { name: /Titanium Mug/ })).toBeVisible();
});

test("SYS-56: Japanese postcode auto-fill on profile and checkout forms and API", async ({ page, request }) => {
  const foundRes = await request.get("/api/postcodes?postcode=4010301");
  expect(foundRes.status()).toBe(200);
  expect(await foundRes.json()).toMatchObject({
    found: true,
    postcode: "401-0301",
    prefecture: "Yamanashi",
    city: "Minamitsuru-gun Fujikawaguchiko-machi",
    streetPrefix: "Funatsu",
  });

  const notFoundRes = await request.get("/api/postcodes?postcode=999-9999");
  expect(notFoundRes.status()).toBe(200);
  expect(await notFoundRes.json()).toMatchObject({ found: false, postcode: "999-9999" });

  const invalidRes = await request.get("/api/postcodes?postcode=123");
  expect(invalidRes.status()).toBe(400);

  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await page.goto("/profile");

  await page.getByLabel("Postcode").fill("100-0001");
  await expect(page.getByLabel("Prefecture")).toHaveValue("Tokyo");
  await expect(page.getByLabel("City")).toHaveValue("Chiyoda-ku");
  await expect(page.getByLabel("Street address")).toHaveValue("Chiyoda");
  await expect(page.getByText("Address auto-filled from postcode.")).toBeVisible();

  await page.getByLabel("Street address").fill("Chiyoda 1-1");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  await page.getByLabel("Postcode").fill("999-9999");
  await expect(page.getByText("Postcode not found in local directory.")).toBeVisible();
  await page.getByLabel("Prefecture").selectOption("Nagano");
  await page.getByLabel("City").fill("Matsumoto-shi");
  await page.getByLabel("Street address").fill("Chuo 2-3-4");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  await page.goto(`/products/${TITANIUM_MUG.id}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page).toHaveURL(/\/cart/);
  await page.goto("/checkout");
  await page.getByLabel("Postcode").fill("401-0301");
  await expect(page.getByLabel("Prefecture")).toHaveValue("Yamanashi");
  await expect(page.getByLabel("City")).toHaveValue("Minamitsuru-gun Fujikawaguchiko-machi");
  await expect(page.getByLabel("Street address")).toHaveValue("Funatsu");
  await page.getByLabel("Street address").fill("Funatsu 1234");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: /Review/i })).toBeVisible();
});
