import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { browseProducts, createProduct } from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { disconnectDatabase } from "@/environment";
import { GET as getPostcode } from "@/app/api/postcodes/route";

describe("PostgreSQL full-text/fuzzy search and offline postcode lookup", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("searches product names, descriptions, category names, and variant labels/SKUs", async () => {
    const bySku = await browseProducts({ search: "HCS-TENT-2P" }, null);
    expect(bySku.products.some((p) => p.id === "prod-fuji-dome-tent")).toBe(true);

    const byLabel = await browseProducts({ search: "450ml" }, null);
    expect(byLabel.products.some((p) => p.id === "prod-titanium-mug")).toBe(true);

    const byCategory = await browseProducts({ search: "Lighting" }, null);
    expect(byCategory.products.length).toBeGreaterThan(0);

    const created = await createProduct({
      name: "Alpine Groundsheet",
      categoryId: "cat-cooking",
      description: "Waterproof ripstop footprint for rocky mountain bivouacs.",
      pictures: [],
      onSale: true,
      sku: "HCS-GROUND-01",
      variantLabel: "Standard",
      price: 3800,
      stock: 5,
    });
    expect(created.ok).toBe(true);

    const byDesc = await browseProducts({ search: "bivouacs" }, null);
    expect(byDesc.products.map((p) => p.name)).toContain("Alpine Groundsheet");
  });

  it("ranks name and SKU matches above description-only matches", async () => {
    const descOnly = await createProduct({
      name: "Plain Canvas Pouch",
      categoryId: "cat-cooking",
      description: "Stores a quartzcompass safely in your pack.",
      pictures: [],
      onSale: true,
      sku: "HCS-POUCH-99",
      variantLabel: "Default",
      price: 1200,
      stock: 5,
    });
    expect(descOnly.ok).toBe(true);

    const nameMatch = await createProduct({
      name: "Quartzcompass Trail Edition",
      categoryId: "cat-cooking",
      description: "Reliable magnetic navigation tool.",
      pictures: [],
      onSale: true,
      sku: "HCS-NAV-01",
      variantLabel: "Default",
      price: 2500,
      stock: 5,
    });
    expect(nameMatch.ok).toBe(true);

    const results = await browseProducts({ search: "quartzcompass" }, null);
    expect(results.products.length).toBe(2);
    expect(results.products[0]?.name).toBe("Quartzcompass Trail Edition");
    expect(results.products[1]?.name).toBe("Plain Canvas Pouch");
  });

  it("tolerates typos via pg_trgm", async () => {
    const typoSearch = await browseProducts({ search: "Titnium" }, null);
    expect(typoSearch.products.some((p) => p.id === "prod-titanium-mug")).toBe(true);
  });

  it("preserves category, price filters, sort order, and pagination alongside search", async () => {
    const filtered = await browseProducts(
      {
        search: "Titanium",
        categoryId: "cat-cooking",
        minPrice: 1000,
        maxPrice: 5000,
        sort: "price-asc",
        page: 1,
      },
      null,
    );
    expect(filtered.products.length).toBeGreaterThan(0);
    for (let i = 1; i < filtered.products.length; i += 1) {
      const current = filtered.products[i];
      const previous = filtered.products[i - 1];
      if (current !== undefined && previous !== undefined) {
        expect(current.minPrice).toBeGreaterThanOrEqual(previous.minPrice);
      }
    }

    const page1 = await browseProducts({ sort: "price-asc", page: 1 }, null);
    const page2 = await browseProducts({ sort: "price-asc", page: 2 }, null);
    expect(page1.totalPages).toBeGreaterThanOrEqual(2);
    expect(page2.products.length).toBeGreaterThan(0);
    const page1Ids = new Set(page1.products.map((p) => p.id));
    expect(page2.products.every((p) => !page1Ids.has(p.id))).toBe(true);
  });

  it("preserves offline Japanese postcode lookup across 24-hour demo reset", async () => {
    const beforeRes = getPostcode(new Request("http://localhost/api/postcodes?postcode=401-0301"));
    const before = (await beforeRes.json()) as { found: boolean };
    await resetToStartingData();
    const afterRes = getPostcode(new Request("http://localhost/api/postcodes?postcode=401-0301"));
    const after = (await afterRes.json()) as { found: boolean };
    expect(before.found).toBe(true);
    expect(after).toEqual(before);
  });
});
