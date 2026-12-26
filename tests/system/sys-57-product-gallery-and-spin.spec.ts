import { expect, test } from "@playwright/test";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

test("catalogue cards show 360° badge and product detail gallery supports thumbnails and 360° spin", async ({ page }) => {
  await page.goto("/");

  const mugCard = page.locator("a", { hasText: "Titanium Mug" }).first();
  await expect(mugCard.getByText("360°")).toBeVisible();

  const spinRequests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/pictures/spins/") && req.url().endsWith(".webp")) {
      spinRequests.push(req.url());
    }
  });

  await mugCard.click();
  await expect(page).toHaveURL(/\/products\/prod-titanium-mug/);

  const mainImg = page.locator("main img").first();
  await expect(mainImg).toHaveAttribute("src", /\/pictures\/renders\/prod-titanium-mug\/hero\.webp$/);
  await expect(page.getByRole("tab", { name: /View picture 2 of 4/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /360°/ })).toBeVisible();

  expect(spinRequests.length).toBe(0);

  await page.getByRole("tab", { name: /View picture 2 of 4/ }).click();
  await expect(mainImg).toHaveAttribute("src", /\/pictures\/renders\/prod-titanium-mug\/alt\.webp$/);

  await page.getByRole("tab", { name: /360°/ }).click();
  const spinRegion = page.getByRole("region", { name: /360° interactive view/ });
  await expect(spinRegion).toBeVisible();
  await expect(spinRegion.getByText("360° · 1/36")).toBeVisible();

  await spinRegion.focus();
  await page.keyboard.press("ArrowRight");
  await expect(spinRegion.getByText("360° · 2/36")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(spinRegion.getByText("360° · 1/36")).toBeVisible();

  const autoSpinBtn = page.getByRole("button", { name: "Auto-spin" });
  await autoSpinBtn.click();
  await expect(page.getByRole("button", { name: "Pause spin" })).toBeVisible();
  await expect(spinRegion.getByText("360° · 1/36")).not.toBeVisible({ timeout: 3000 });
  await page.getByRole("button", { name: "Pause spin" }).click();

  expect(spinRequests.length).toBeGreaterThan(0);
});

test("staff can view and edit 360° spin frame URLs and products without spin frames degrade cleanly", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("staff@demo.hoshizora.example");
  await page.getByLabel("Password").fill("campfire-demo-1");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/staff/);

  await page.goto("/staff/products/new");
  await page.getByLabel("Name").fill("Field Compass");
  await page.getByLabel("Description").fill("Simple baseplate compass for trail navigation.");
  await page.getByLabel("Initial variant SKU").fill("HCS-COMP-01");
  await page.getByLabel("Price (JPY, min ¥50)").fill("1800");
  await page.getByLabel("Initial stock").fill("5");
  await page.getByLabel("Picture URLs (one per line, optional)").fill("/pictures/renders/prod-titanium-mug/hero.webp");
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page).toHaveURL(/\/staff\/products$/);

  const row = page.locator("tr", { hasText: "Field Compass" });
  await row.getByRole("link", { name: "Edit" }).click();
  await expect(page).toHaveURL(/\/staff\/products\/(?!new$)[^/]+$/);
  const editMain = page.locator("main").filter({ has: page.getByRole("heading", { name: "Edit product" }) });
  await expect(editMain).toBeVisible();
  const spinField = editMain.getByLabel("360° spin frame URLs (one per line, optional)");
  await expect(spinField).toHaveValue("");
  const productId = page.url().split("/").pop() ?? "";
  expect(productId.length).toBeGreaterThan(0);

  await page.goto(`/products/${productId}`);
  await expect(page.getByRole("heading", { name: "Field Compass" })).toBeVisible();
  await expect(page.getByRole("tab", { name: /360°/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "360° view" })).toHaveCount(0);

  await page.goto(`/staff/products/${productId}`);
  const editMainAfter = page.locator("main").filter({ has: page.getByRole("heading", { name: "Edit product" }) });
  await editMainAfter.getByLabel("360° spin frame URLs (one per line, optional)").fill(
    "/pictures/spins/prod-titanium-mug/00.webp\n/pictures/spins/prod-titanium-mug/01.webp",
  );
  await editMainAfter.getByRole("button", { name: "Save product" }).click();
  await expect(page).toHaveURL(/\/staff\/products$/);

  await page.goto(`/products/${productId}`);
  await expect(page.getByRole("tab", { name: /360°/ })).toBeVisible();
});
