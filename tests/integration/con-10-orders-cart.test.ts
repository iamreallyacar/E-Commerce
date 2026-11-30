import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addToCart, cartForPaying, customerCart, emptyCart } from "@/cart";
import { resetToStartingData } from "@/demo";
import { disconnectDatabase, inTransaction } from "@/environment";
import { availableToCustomer } from "@/stock";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

describe("CON-10 Orders → Cart", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("reading the demo customer's cart inside a transaction returns the checked cart as CON-5 does, with the product locked as in CON-9", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);

    let signalLockAcquired!: () => void;
    const lockAcquired = new Promise<void>((resolve) => {
      signalLockAcquired = resolve;
    });
    let releaseFirst!: () => void;
    const firstHold = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const firstTransaction = inTransaction(
      async (tx1) => {
        const cart = await cartForPaying(tx1, DEMO_CUSTOMER.id);
        signalLockAcquired();
        await firstHold;
        return cart;
      },
      { timeLimitMs: 5_000 },
    );

    await lockAcquired;
    let secondFinished = false;
    const secondTransaction = inTransaction(
      async (tx2) => {
        const counts = await availableToCustomer(tx2, [TITANIUM_MUG.id], DEMO_CUSTOMER.id, { lock: true });
        secondFinished = true;
        return counts.get(TITANIUM_MUG.id);
      },
      { timeLimitMs: 5_000 },
    );

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(secondFinished).toBe(false);

    releaseFirst();
    const [cart, secondCount] = await Promise.all([firstTransaction, secondTransaction]);
    expect(secondFinished).toBe(true);
    expect(secondCount).toBe(TITANIUM_MUG.stock);
    expect(cart).toEqual({
      lines: [
        {
          productId: TITANIUM_MUG.id,
          name: TITANIUM_MUG.name,
          price: TITANIUM_MUG.priceYen,
          quantity: 1,
          lineTotal: TITANIUM_MUG.priceYen,
          problem: null,
        },
      ],
      subtotal: TITANIUM_MUG.priceYen,
      canCheckOut: true,
    });
  });

  it("emptying the demo customer's cart leaves it with no lines", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 2);
    await inTransaction((transaction) => emptyCart(transaction, DEMO_CUSTOMER.id), { timeLimitMs: 5_000 });

    const cart = await customerCart(DEMO_CUSTOMER.id);
    expect(cart).toEqual({ lines: [], subtotal: 0, canCheckOut: false });
  });
});
