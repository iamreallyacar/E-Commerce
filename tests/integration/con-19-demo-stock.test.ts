import { afterAll, describe, expect, it } from "vitest";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { productNumbers } from "@/stock";
import { TITANIUM_MUG } from "../support/starting-data";

const EXTRA_PRODUCT = "prod-con19-extra";

describe("CON-19 Demo → Stock", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("loading the starting stock replaces all stock and removes every hold, so the starting product has its starting stock and 0 held units", async () => {
    // Committed before the reset starts, so a reset that only added would leave them in place.
    await database().stock.create({ data: { productId: EXTRA_PRODUCT, units: 4 } });
    await database().hold.createMany({
      data: [
        { orderId: "order-con19", productId: EXTRA_PRODUCT, customerId: "acct-con19", units: 2 },
        { orderId: "order-con19", productId: TITANIUM_MUG.id, customerId: "acct-con19", units: 3 },
      ],
    });
    await resetToStartingData();
    const numbers = await productNumbers(database(), [TITANIUM_MUG.id, EXTRA_PRODUCT], null);
    expect(numbers.get(TITANIUM_MUG.id)).toEqual({ stock: TITANIUM_MUG.stock, held: 0, available: TITANIUM_MUG.stock });
    expect(numbers.get(EXTRA_PRODUCT)).toEqual({ stock: 0, held: 0, available: 0 });
  });
});
