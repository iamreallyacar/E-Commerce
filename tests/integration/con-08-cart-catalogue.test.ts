import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { variantsForCart } from "@/catalogue";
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

  it("asking for the starting variant returns its current product name, variant label, SKU, price, and that it is on sale", async () => {
    const variants = await variantsForCart(database(), [TITANIUM_MUG.id]);
    expect(variants.get(TITANIUM_MUG.id)).toEqual({
      exists: true,
      productId: TITANIUM_MUG.id,
      variantId: TITANIUM_MUG.id,
      productName: TITANIUM_MUG.name,
      variantLabel: "450ml / Raw Titanium",
      sku: "HCS-MUG-450",
      price: TITANIUM_MUG.priceYen,
      onSale: true,
    });
  });

  it("asking for an off-sale product returns that its variant exists and is off sale", async () => {
    await database().product.update({ where: { id: TITANIUM_MUG.id }, data: { onSale: false } });
    const variants = await variantsForCart(database(), [TITANIUM_MUG.id]);
    expect(variants.get(TITANIUM_MUG.id)).toEqual({
      exists: true,
      productId: TITANIUM_MUG.id,
      variantId: TITANIUM_MUG.id,
      productName: TITANIUM_MUG.name,
      variantLabel: "450ml / Raw Titanium",
      sku: "HCS-MUG-450",
      price: TITANIUM_MUG.priceYen,
      onSale: false,
    });
  });

  it("asking for a variant id that doesn't exist returns that it doesn't exist", async () => {
    const variants = await variantsForCart(database(), ["var-does-not-exist"]);
    expect(variants.get("var-does-not-exist")).toEqual({ exists: false });
  });
});
