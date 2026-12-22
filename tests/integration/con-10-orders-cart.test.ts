import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { registerCustomer } from "@/accounts";
import { addToCart, cartForPaying, customerCart, emptyCart } from "@/cart";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, inTransaction } from "@/environment";
import { availableToCustomer, holdUnits } from "@/stock";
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
    await expect(
      inTransaction(
        async (tx2) => {
          await tx2.$executeRaw`SET LOCAL lock_timeout = '50ms'`;
          return availableToCustomer(tx2, [TITANIUM_MUG.id], DEMO_CUSTOMER.id, { lock: true });
        },
        { timeLimitMs: 5_000 },
      ),
    ).rejects.toThrow();

    releaseFirst();
    const cart = await firstTransaction;
    const secondCount = await inTransaction(
      async (tx3) => {
        const counts = await availableToCustomer(tx3, [TITANIUM_MUG.id], DEMO_CUSTOMER.id, { lock: true });
        return counts.get(TITANIUM_MUG.id);
      },
      { timeLimitMs: 5_000 },
    );
    expect(secondCount).toBe(TITANIUM_MUG.stock);
    expect(cart).toEqual({
      lines: [
        {
          productId: TITANIUM_MUG.id,
          variantId: TITANIUM_MUG.id,
          name: TITANIUM_MUG.name,
          variantLabel: "450ml / Raw Titanium",
          sku: "HCS-MUG-450",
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

  it("last-unit race at payment start: two customers racing for the last unit results in exactly one hold and one refusal", async () => {
    await database().stock.update({ where: { variantId: TITANIUM_MUG.id }, data: { units: 1 } });
    const second = await registerCustomer("Second Shopper", "second-racer@example.com", "password123");
    if (!second.ok) {
      throw new Error("Expected second customer registration to succeed");
    }

    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    await addToCart(second.account.id, TITANIUM_MUG.id, 1);

    const attempt = (customerId: string, orderId: string) =>
      inTransaction(
        async (tx) => {
          const cart = await cartForPaying(tx, customerId);
          if (!cart.canCheckOut) {
            return "refused" as const;
          }
          const held = await holdUnits(
            tx,
            orderId,
            customerId,
            cart.lines.map((line) => ({ variantId: line.variantId, units: line.quantity })),
          );
          return held.ok ? ("held" as const) : ("refused" as const);
        },
        { timeLimitMs: 5_000 },
      );

    const results = await Promise.all([
      attempt(DEMO_CUSTOMER.id, "order-race-1"),
      attempt(second.account.id, "order-race-2"),
    ]);

    expect(results.sort()).toEqual(["held", "refused"]);
  });

  it("cart reflects updated store price before paying starts", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 2);
    await database().productVariant.update({ where: { id: TITANIUM_MUG.id }, data: { price: 3100 } });

    const cart = await customerCart(DEMO_CUSTOMER.id);
    expect(cart.lines[0]?.price).toBe(3100);
    expect(cart.subtotal).toBe(6200);
  });
});
