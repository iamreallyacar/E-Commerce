import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addToCart, customerCart } from "@/cart";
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
            name: TITANIUM_MUG.name,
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
            name: TITANIUM_MUG.name,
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
});
