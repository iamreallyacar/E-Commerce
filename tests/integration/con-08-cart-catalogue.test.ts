import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { productsForCart } from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { TITANIUM_MUG } from "../support/starting-data";

describe("CON-8 Cart → Catalogue", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("asking for the starting product returns its current name, price, and that it is on sale", async () => {
    const products = await productsForCart(database(), [TITANIUM_MUG.id]);
    expect(products.get(TITANIUM_MUG.id)).toEqual({
      exists: true,
      name: TITANIUM_MUG.name,
      price: TITANIUM_MUG.priceYen,
      onSale: true,
    });
  });

  it("asking for an off-sale product returns that it exists and is off sale", async () => {
    await database().product.update({ where: { id: TITANIUM_MUG.id }, data: { onSale: false } });
    const products = await productsForCart(database(), [TITANIUM_MUG.id]);
    expect(products.get(TITANIUM_MUG.id)).toEqual({
      exists: true,
      name: TITANIUM_MUG.name,
      price: TITANIUM_MUG.priceYen,
      onSale: false,
    });
  });

  it("asking for a product id that doesn't exist returns that it doesn't exist", async () => {
    const products = await productsForCart(database(), ["prod-does-not-exist"]);
    expect(products.get("prod-does-not-exist")).toEqual({ exists: false });
  });
});
