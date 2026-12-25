import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { startingData } from "./starting-data";

const PUBLIC_ADDRESS = "https://store.example";

describe("starting data", () => {
  it("every product's category exists in the starting data", () => {
    const data = startingData(PUBLIC_ADDRESS);
    const categoryIds = data.categories.map((category) => category.id);
    for (const product of data.products) {
      expect(categoryIds).toContain(product.categoryId);
    }
  });

  it("every starting picture and spin frame address is PUBLIC_ADDRESS followed by a file that exists in public/pictures", () => {
    const products = startingData(PUBLIC_ADDRESS).products;
    const pictures = products.flatMap((product) => product.pictures);
    const spinFrames = products.flatMap((product) => product.spinFrames ?? []);
    expect(pictures.length).toBeGreaterThan(0);
    expect(spinFrames.length).toBeGreaterThan(0);
    for (const picture of pictures) {
      expect(picture).toMatch(new RegExp(`^${PUBLIC_ADDRESS}/pictures/.+$`));
      expect(existsSync(`public${picture.slice(PUBLIC_ADDRESS.length)}`)).toBe(true);
    }
    for (const frame of spinFrames) {
      expect(frame).toMatch(new RegExp(`^${PUBLIC_ADDRESS}/pictures/spins/.+\\.webp$`));
      expect(existsSync(`public${frame.slice(PUBLIC_ADDRESS.length)}`)).toBe(true);
    }
  });

  it("every starting product has a valid existing .glb model and positive pack specs", () => {
    const products = startingData(PUBLIC_ADDRESS).products;
    expect(products.length).toBe(32);
    for (const product of products) {
      expect(product.modelUrl).toMatch(/^\/models\/.+\.glb$/);
      expect(existsSync(`public${product.modelUrl ?? ""}`)).toBe(true);
      expect(product.weightGrams).toBeGreaterThan(0);
      expect(product.packedVolumeMl).toBeGreaterThan(0);
    }
  });

  it("every starting variant has exactly one stock entry, and every stock entry names a starting variant", () => {
    const data = startingData(PUBLIC_ADDRESS);
    const variantIds = data.variants.map((variant) => variant.id).sort();
    const stockVariantIds = data.stock.map((entry) => entry.variantId).sort();
    expect(stockVariantIds).toEqual(variantIds);

    const skuLower = data.variants.map((v) => v.sku.toLowerCase());
    expect(new Set(skuLower).size).toBe(skuLower.length);
  });

  it("meets the full demo seed counts including multi-variant camping gear", () => {
    const data = startingData(PUBLIC_ADDRESS);
    expect(data.products.length).toBeGreaterThanOrEqual(30);
    expect(data.categories.length).toBeGreaterThanOrEqual(5);
    expect(data.stock.filter((entry) => entry.units > 0 && entry.units <= 5).length).toBeGreaterThanOrEqual(2);
    expect(data.stock.filter((entry) => entry.units === 0).length).toBeGreaterThanOrEqual(1);
    expect(data.accounts.some((account) => account.role === "customer")).toBe(true);
    expect(data.accounts.some((account) => account.role === "staff")).toBe(true);
    for (const variant of data.variants) {
      expect(variant.price).toBeGreaterThanOrEqual(50);
    }
    const countsByProduct = new Map<string, number>();
    for (const v of data.variants) {
      countsByProduct.set(v.productId, (countsByProduct.get(v.productId) ?? 0) + 1);
    }
    expect([...countsByProduct.values()].some((count) => count > 1)).toBe(true);
  });
});
