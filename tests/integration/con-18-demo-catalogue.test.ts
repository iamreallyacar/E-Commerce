import { afterAll, describe, expect, it } from "vitest";
import { listProducts } from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { TITANIUM_MUG } from "../support/starting-data";

describe("CON-18 Demo → Catalogue", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("loading the starting categories and products replaces them all, so the product list holds exactly the starting products with their fixed ids", async () => {
    await resetToStartingData();
    const startingIds = (await listProducts(null)).map((product) => product.id).sort();
    expect(startingIds.length).toBeGreaterThanOrEqual(30);
    expect(startingIds).toContain(TITANIUM_MUG.id);

    await database().category.create({ data: { id: "cat-con18-extra", name: "Extra" } });
    await database().product.create({
      data: {
        id: "prod-con18-extra",
        categoryId: "cat-con18-extra",
        name: "Extra Lantern",
        description: "Not in the starting data.",
        price: 900,
        pictures: [],
        onSale: true,
        addedAt: new Date(),
      },
    });
    await resetToStartingData();
    expect((await listProducts(null)).map((product) => product.id).sort()).toEqual(startingIds);
  });
});
