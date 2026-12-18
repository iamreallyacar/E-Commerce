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

  it("every starting picture address is PUBLIC_ADDRESS followed by a file that exists in public/pictures", () => {
    const pictures = startingData(PUBLIC_ADDRESS).products.flatMap((product) => product.pictures);
    expect(pictures.length).toBeGreaterThan(0);
    for (const picture of pictures) {
      expect(picture).toMatch(new RegExp(`^${PUBLIC_ADDRESS}/pictures/[^/]+$`));
      expect(existsSync(`public${picture.slice(PUBLIC_ADDRESS.length)}`)).toBe(true);
    }
  });

  it("every starting product has exactly one stock entry, and every stock entry names a starting product", () => {
    const data = startingData(PUBLIC_ADDRESS);
    const productIds = data.products.map((product) => product.id).sort();
    const stockProductIds = data.stock.map((entry) => entry.productId).sort();
    expect(stockProductIds).toEqual(productIds);
  });

  it("meets the full demo seed counts: >= 30 products, >= 5 categories, >= 2 low stock, >= 1 out of stock, customer & staff accounts", () => {
    const data = startingData(PUBLIC_ADDRESS);
    expect(data.products.length).toBeGreaterThanOrEqual(30);
    expect(data.categories.length).toBeGreaterThanOrEqual(5);
    expect(data.stock.filter((entry) => entry.units > 0 && entry.units <= 5).length).toBeGreaterThanOrEqual(2);
    expect(data.stock.filter((entry) => entry.units === 0).length).toBeGreaterThanOrEqual(1);
    expect(data.accounts.some((account) => account.role === "customer")).toBe(true);
    expect(data.accounts.some((account) => account.role === "staff")).toBe(true);
    for (const product of data.products) {
      expect(product.price).toBeGreaterThanOrEqual(50);
    }
  });
});
