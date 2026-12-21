import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  addToCart,
  addToVisitorCart,
  customerCart,
  mergeVisitorCart,
  removeFromCart,
  removeFromVisitorCart,
  updateCartQuantity,
  updateVisitorCartQuantity,
  visitorCart,
} from "@/cart";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

describe("CON-5 Pages → Cart", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("adding 1 of the starting product to the demo customer's empty cart returns one line with its name, current price, quantity 1, line total, the subtotal, and checkout can start", async () => {
    const outcome = await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    expect(outcome).toEqual({
      ok: true,
      cart: {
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
      },
    });
  });

  it("adding the same product again combines it onto the one line", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const outcome = await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    expect(outcome).toEqual({
      ok: true,
      cart: {
        lines: [
          {
            productId: TITANIUM_MUG.id,
            variantId: TITANIUM_MUG.id,
            name: TITANIUM_MUG.name,
            variantLabel: "450ml / Raw Titanium",
            sku: "HCS-MUG-450",
            price: TITANIUM_MUG.priceYen,
            quantity: 2,
            lineTotal: TITANIUM_MUG.priceYen * 2,
            problem: null,
          },
        ],
        subtotal: TITANIUM_MUG.priceYen * 2,
        canCheckOut: true,
      },
    });
  });

  it("showing the demo customer's cart after that returns the same line", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const cart = await customerCart(DEMO_CUSTOMER.id);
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

  it("adding more than the available count is refused as only N available, with N the available count", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, TITANIUM_MUG.stock);
    const outcome = await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    expect(outcome).toEqual({ ok: false, refusal: "only-available", available: TITANIUM_MUG.stock });
    const cart = await customerCart(DEMO_CUSTOMER.id);
    expect(cart.lines[0]?.quantity).toBe(TITANIUM_MUG.stock);
  });

  it("adding a product that doesn't exist or is off sale is refused as no longer available", async () => {
    const missingOutcome = await addToCart(DEMO_CUSTOMER.id, "prod-does-not-exist", 1);
    expect(missingOutcome).toEqual({ ok: false, refusal: "no-longer-available" });

    await database().product.update({ where: { id: TITANIUM_MUG.id }, data: { onSale: false } });
    const offSaleOutcome = await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    expect(offSaleOutcome).toEqual({ ok: false, refusal: "no-longer-available" });
  });

  it("updating quantity accepts positive integers within available stock and rejects invalid or over-stock values", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);

    const updated = await updateCartQuantity(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 3);
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.cart.lines[0]?.quantity).toBe(3);
      expect(updated.cart.subtotal).toBe(TITANIUM_MUG.priceYen * 3);
    }

    expect(await updateCartQuantity(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 0)).toEqual({
      ok: false,
      refusal: "invalid-quantity",
    });
    expect(await updateCartQuantity(DEMO_CUSTOMER.id, TITANIUM_MUG.id, -2)).toEqual({
      ok: false,
      refusal: "invalid-quantity",
    });
    expect(await updateCartQuantity(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1.5)).toEqual({
      ok: false,
      refusal: "invalid-quantity",
    });
    expect(await updateCartQuantity(DEMO_CUSTOMER.id, TITANIUM_MUG.id, TITANIUM_MUG.stock + 1)).toEqual({
      ok: false,
      refusal: "only-available",
      available: TITANIUM_MUG.stock,
    });
  });

  it("removing an item deletes it from the customer's cart", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 2);
    const afterRemove = await removeFromCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id);
    expect(afterRemove).toEqual({ lines: [], subtotal: 0, canCheckOut: false });
  });

  it("visitor cart operations enforce stock/on-sale limits and merge into customer cart on login", async () => {
    const added = await addToVisitorCart([], TITANIUM_MUG.id, 2);
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.cart.subtotal).toBe(TITANIUM_MUG.priceYen * 2);

    const updated = await updateVisitorCartQuantity(added.lines, TITANIUM_MUG.id, 3);
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.cart.lines[0]?.quantity).toBe(3);

    expect(await updateVisitorCartQuantity(updated.lines, TITANIUM_MUG.id, TITANIUM_MUG.stock + 1)).toEqual({
      ok: false,
      refusal: "only-available",
      available: TITANIUM_MUG.stock,
    });

    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const merged = await mergeVisitorCart(DEMO_CUSTOMER.id, updated.lines);
    expect(merged.lines[0]?.quantity).toBe(4);

    const afterVisitorRemove = removeFromVisitorCart(updated.lines, TITANIUM_MUG.id);
    expect(await visitorCart(afterVisitorRemove)).toEqual({ lines: [], subtotal: 0, canCheckOut: false });
  });

  it("merging INT4-overflowing visitor cart quantities clamps safely instead of crashing", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const merged = await mergeVisitorCart(DEMO_CUSTOMER.id, [
      { variantId: TITANIUM_MUG.id, quantity: 2_147_483_647 },
      { variantId: TITANIUM_MUG.id, quantity: 10 },
    ]);
    expect(merged.lines[0]?.quantity).toBe(2_147_483_647);
    expect(merged.lines[0]?.problem).toEqual({ kind: "only-available", available: TITANIUM_MUG.stock });
    expect(merged.canCheckOut).toBe(false);
  });
});
