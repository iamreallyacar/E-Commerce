import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, inTransaction } from "@/environment";
import { holdUnits, productNumbers, sellHeldUnits } from "@/stock";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

describe("CON-11 Orders → Stock", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("holding 1 unit for an order inside a transaction raises the held units by 1 and leaves the stock unchanged", async () => {
    const outcome = await inTransaction(
      (transaction) => holdUnits(transaction, "order-1", DEMO_CUSTOMER.id, [{ productId: TITANIUM_MUG.id, units: 1 }]),
      { timeLimitMs: 5_000 },
    );

    expect(outcome).toEqual({ ok: true });
    const numbers = await productNumbers(database(), [TITANIUM_MUG.id], null);
    expect(numbers.get(TITANIUM_MUG.id)).toEqual({
      stock: TITANIUM_MUG.stock,
      held: 1,
      available: TITANIUM_MUG.stock - 1,
    });
  });

  it("selling an order's held units lowers the stock and the held units by 1", async () => {
    await inTransaction(
      (transaction) => holdUnits(transaction, "order-1", DEMO_CUSTOMER.id, [{ productId: TITANIUM_MUG.id, units: 1 }]),
      { timeLimitMs: 5_000 },
    );

    await inTransaction((transaction) => sellHeldUnits(transaction, "order-1"), { timeLimitMs: 5_000 });

    const numbers = await productNumbers(database(), [TITANIUM_MUG.id], null);
    expect(numbers.get(TITANIUM_MUG.id)).toEqual({
      stock: TITANIUM_MUG.stock - 1,
      held: 0,
      available: TITANIUM_MUG.stock - 1,
    });
  });

  it("holding more units than are available is refused as not enough available", async () => {
    const outcome = await inTransaction(
      (transaction) =>
        holdUnits(transaction, "order-1", DEMO_CUSTOMER.id, [{ productId: TITANIUM_MUG.id, units: TITANIUM_MUG.stock + 1 }]),
      { timeLimitMs: 5_000 },
    );

    expect(outcome).toEqual({
      ok: false,
      refusal: "not-enough-available",
      productId: TITANIUM_MUG.id,
    });
    const numbers = await productNumbers(database(), [TITANIUM_MUG.id], null);
    expect(numbers.get(TITANIUM_MUG.id)).toEqual({
      stock: TITANIUM_MUG.stock,
      held: 0,
      available: TITANIUM_MUG.stock,
    });
  });
});
