import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { browseProducts, categoryById, listCategories, listProducts, PAGE_SIZE, parseProductListQuery, productForPage } from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { INTEGRATION_TEST_PUBLIC_ADDRESS } from "../support/integration-settings";
import { COOKING, TITANIUM_MUG } from "../support/starting-data";

const MUG_PICTURE = `${INTEGRATION_TEST_PUBLIC_ADDRESS}${TITANIUM_MUG.picturePath}`;

describe("CON-4 Pages → Catalogue", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("after setup, the product list for a visitor includes the starting product with its name, price, picture address and available count", async () => {
    const products = await listProducts(null);
    expect(products.length).toBeGreaterThanOrEqual(30);
    expect(products[0]).toEqual({
      id: TITANIUM_MUG.id,
      name: TITANIUM_MUG.name,
      minPrice: TITANIUM_MUG.priceYen,
      hasMultiplePrices: true,
      firstPicture: MUG_PICTURE,
      hasSpin: true,
      weatherTags: ["clear-day", "cold-night"],
      tempRatingC: null,
      available: 17,
      variantCount: 2,
    });
  });

  it("asking for the starting product by its id returns it with its on-sale variants", async () => {
    const outcome = await productForPage(TITANIUM_MUG.id, null);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.product.id).toBe(TITANIUM_MUG.id);
    expect(outcome.product.name).toBe(TITANIUM_MUG.name);
    expect(outcome.product.pictures).toEqual([
      `${INTEGRATION_TEST_PUBLIC_ADDRESS}/pictures/renders/${TITANIUM_MUG.id}/hero.webp`,
      `${INTEGRATION_TEST_PUBLIC_ADDRESS}/pictures/renders/${TITANIUM_MUG.id}/alt.webp`,
      `${INTEGRATION_TEST_PUBLIC_ADDRESS}/pictures/renders/${TITANIUM_MUG.id}/back.webp`,
      `${INTEGRATION_TEST_PUBLIC_ADDRESS}/pictures/renders/${TITANIUM_MUG.id}/detail.webp`,
    ]);
    expect(outcome.product.spinFrames).toHaveLength(36);
    expect(outcome.product.variants).toEqual([
      { id: TITANIUM_MUG.id, sku: "HCS-MUG-450", label: "450ml / Raw Titanium", price: 2400, available: 10 },
      { id: "var-titanium-mug-600", sku: "HCS-MUG-600", label: "600ml / Raw Titanium", price: 2900, available: 7 },
    ]);
  });

  it("asking for a product id that doesn't exist is refused as product not found", async () => {
    expect(await productForPage("prod-no-such-product", null)).toEqual({ ok: false, refusal: "product-not-found" });
  });

  it("a product taken off sale is left out of the product list, and asking for it is refused as product off sale", async () => {
    await database().product.update({ where: { id: TITANIUM_MUG.id }, data: { onSale: false } });
    const products = await listProducts(null);
    expect(products.some((product) => product.id === TITANIUM_MUG.id)).toBe(false);
    expect(await productForPage(TITANIUM_MUG.id, null)).toEqual({ ok: false, refusal: "product-off-sale" });
  });

  it("paginates 20 per page, searches by name case-insensitively, filters by category/price, and sorts", async () => {
    const page1 = await browseProducts({ page: 1 }, null);
    const page2 = await browseProducts({ page: 2 }, null);
    expect(page1.products.length).toBe(PAGE_SIZE);
    expect(page2.products.length).toBe(page1.totalProducts - PAGE_SIZE);
    expect(page1.totalPages).toBe(2);

    const searchByName = await browseProducts({ search: "titanium" }, null);
    expect(searchByName.products.length).toBeGreaterThanOrEqual(1);
    expect(searchByName.products.every((product) => product.name.toLowerCase().includes("titanium"))).toBe(true);

    const searchDescriptionOnly = await browseProducts({ search: "borosilicate" }, null);
    expect(searchDescriptionOnly.products.map((product) => product.id)).toContain("prod-candle-lantern");

    const filtered = await browseProducts({ categoryId: COOKING.id, minPrice: 2000, maxPrice: 5000, sort: "price-asc" }, null);
    const filteredPrices = filtered.products.map((product) => product.minPrice);
    expect(filteredPrices.length).toBeGreaterThanOrEqual(1);
    for (const price of filteredPrices) {
      expect(price).toBeGreaterThanOrEqual(2000);
      expect(price).toBeLessThanOrEqual(5000);
    }
    expect(filteredPrices).toEqual([...filteredPrices].sort((a, b) => a - b));

    const sortedDesc = await browseProducts({ sort: "price-desc" }, null);
    const descPrices = sortedDesc.products.map((product) => product.minPrice);
    expect(descPrices).toEqual([...descPrices].sort((a, b) => b - a));

    const hugeMin = await browseProducts(parseProductListQuery({ minPrice: "9999999999" }), null);
    expect(hugeMin.products).toEqual([]);
    const hugeMax = await browseProducts(parseProductListQuery({ maxPrice: "9999999999" }), null);
    expect(hugeMax.totalProducts).toBe(page1.totalProducts);
  });

  it("lists categories with on-sale counts and looks up a category by id", async () => {
    const categories = await listCategories();
    expect(categories.length).toBeGreaterThanOrEqual(5);
    const cooking = await categoryById(COOKING.id);
    expect(cooking?.name).toBe(COOKING.name);
    expect(cooking?.onSaleCount).toBeGreaterThan(0);
    expect(await categoryById("cat-does-not-exist")).toBeNull();
  });
});
