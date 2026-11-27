import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { productNumbers } from "@/stock";
import { TITANIUM_MUG } from "../support/starting-data";

const HOLDER = "acct-con07-holder";

describe("CON-7 Catalogue → Stock", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("after setup, asking for the starting product's numbers returns its starting stock, 0 held units, and an available count equal to the stock", async () => {
    const numbers = await productNumbers(database(), [TITANIUM_MUG.id], null);
    expect(numbers.get(TITANIUM_MUG.id)).toEqual({ stock: TITANIUM_MUG.stock, held: 0, available: TITANIUM_MUG.stock });
  });

  it("after a customer holds 1 unit, asking again returns 1 held unit and an available count 1 lower for other viewers", async () => {
    // Holds come with paying in slice 5, so the hold is put in place directly (WRITING INTEGRATION TESTS in TESTING.md).
    await database().hold.create({ data: { orderId: "order-con07", productId: TITANIUM_MUG.id, customerId: HOLDER, units: 1 } });
    const forVisitor = await productNumbers(database(), [TITANIUM_MUG.id], null);
    const forOtherCustomer = await productNumbers(database(), [TITANIUM_MUG.id], "acct-con07-other");
    const forHolder = await productNumbers(database(), [TITANIUM_MUG.id], HOLDER);
    expect(forVisitor.get(TITANIUM_MUG.id)).toEqual({ stock: TITANIUM_MUG.stock, held: 1, available: TITANIUM_MUG.stock - 1 });
    expect(forOtherCustomer.get(TITANIUM_MUG.id)?.available).toBe(TITANIUM_MUG.stock - 1);
    expect(forHolder.get(TITANIUM_MUG.id)?.available).toBe(TITANIUM_MUG.stock);
  });
});
