import { afterAll, beforeEach, expect, test } from "vitest";
import { browseProducts, createProduct, productForPage, updateProduct } from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { disconnectDatabase } from "@/environment";

beforeEach(async () => {
  await resetToStartingData();
});

afterAll(async () => {
  await disconnectDatabase();
});

test("weather tags and comfort temperature rating validate and persist on create and update", async () => {
  const invalidTag = await createProduct({
    name: "Storm Bivy",
    description: "Waterproof emergency shelter.",
    categoryId: "cat-shelter",
    pictures: [],
    weatherTags: ["blizzard"],
    tempRatingC: -5,
    onSale: true,
    sku: "HCS-STORM-1",
    variantLabel: "Standard",
    price: 12000,
    stock: 4,
  });
  expect(invalidTag.ok).toBe(false);
  if (!invalidTag.ok && invalidTag.refusal === "validation") {
    expect(invalidTag.errors.weatherTags).toBeDefined();
  }

  const invalidTemp = await createProduct({
    name: "Storm Bivy",
    description: "Waterproof emergency shelter.",
    categoryId: "cat-shelter",
    pictures: [],
    weatherTags: ["rain"],
    tempRatingC: -99,
    onSale: true,
    sku: "HCS-STORM-2",
    variantLabel: "Standard",
    price: 12000,
    stock: 4,
  });
  expect(invalidTemp.ok).toBe(false);
  if (!invalidTemp.ok && invalidTemp.refusal === "validation") {
    expect(invalidTemp.errors.tempRatingC).toBeDefined();
  }

  const created = await createProduct({
    name: "Storm Bivy",
    description: "Waterproof emergency shelter.",
    categoryId: "cat-shelter",
    pictures: [],
    weatherTags: ["Rain", "wind", "rain"],
    tempRatingC: -4,
    onSale: true,
    sku: "HCS-STORM-3",
    variantLabel: "Standard",
    price: 12000,
    stock: 4,
  });
  expect(created.ok).toBe(true);
  if (!created.ok) return;

  const pageResult = await productForPage(created.productId, null);
  expect(pageResult.ok).toBe(true);
  if (pageResult.ok) {
    expect(pageResult.product.weatherTags).toEqual(["rain", "wind"]);
    expect(pageResult.product.tempRatingC).toBe(-4);
  }

  const listed = await browseProducts({ search: "Storm Bivy" }, null);
  expect(listed.products[0]?.weatherTags).toEqual(["rain", "wind"]);
  expect(listed.products[0]?.tempRatingC).toBe(-4);

  const cleared = await updateProduct(created.productId, {
    name: "Storm Bivy",
    description: "Waterproof emergency shelter.",
    categoryId: "cat-shelter",
    pictures: [],
    weatherTags: [],
    tempRatingC: null,
    onSale: true,
  });
  expect(cleared.ok).toBe(true);

  const afterClear = await productForPage(created.productId, null);
  expect(afterClear.ok).toBe(true);
  if (afterClear.ok) {
    expect(afterClear.product.weatherTags).toEqual([]);
    expect(afterClear.product.tempRatingC).toBeNull();
  }
});
