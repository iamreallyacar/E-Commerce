import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { listProducts, productForPage } from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { INTEGRATION_TEST_PUBLIC_ADDRESS } from "../support/integration-settings";
import { TITANIUM_MUG } from "../support/starting-data";

const MUG_PICTURE = `${INTEGRATION_TEST_PUBLIC_ADDRESS}${TITANIUM_MUG.picturePath}`;

describe("CON-4 Pages → Catalogue", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("after setup, the product list for a visitor returns the one starting product with its name, price, picture address and available count", async () => {
    expect(await listProducts(null)).toEqual([
      { id: TITANIUM_MUG.id, name: TITANIUM_MUG.name, price: TITANIUM_MUG.priceYen, firstPicture: MUG_PICTURE, available: TITANIUM_MUG.stock },
    ]);
  });

  it("asking for the starting product by its id returns it", async () => {
    expect(await productForPage(TITANIUM_MUG.id, null)).toEqual({
      ok: true,
      product: {
        id: TITANIUM_MUG.id,
        name: TITANIUM_MUG.name,
        description: TITANIUM_MUG.description,
        price: TITANIUM_MUG.priceYen,
        pictures: [MUG_PICTURE],
        available: TITANIUM_MUG.stock,
      },
    });
  });

  it("asking for a product id that doesn't exist is refused as product not found", async () => {
    expect(await productForPage("prod-no-such-product", null)).toEqual({ ok: false, refusal: "product-not-found" });
  });

  it("a product taken off sale is left out of the product list, and asking for it is refused as product off sale", async () => {
    // Milestone 1 has no staff tools to take a product off sale (WRITING INTEGRATION TESTS in TESTING.md).
    await database().product.update({ where: { id: TITANIUM_MUG.id }, data: { onSale: false } });
    expect(await listProducts(null)).toEqual([]);
    expect(await productForPage(TITANIUM_MUG.id, null)).toEqual({ ok: false, refusal: "product-off-sale" });
  });
});
