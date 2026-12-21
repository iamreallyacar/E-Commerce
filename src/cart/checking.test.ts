import { describe, expect, it } from "vitest";
import type { CartVariant } from "@/catalogue";
import { checkCart } from "./checking";

describe("checking", () => {
  it("Line totals and the subtotal are quantity times Catalogue's current price", () => {
    const variants = new Map<string, CartVariant>([
      [
        "var-mug-450",
        {
          exists: true,
          productId: "prod-mug",
          variantId: "var-mug-450",
          productName: "Titanium Mug",
          variantLabel: "450ml",
          sku: "HCS-MUG-450",
          price: 2400,
          onSale: true,
        },
      ],
      [
        "var-candle",
        {
          exists: true,
          productId: "prod-candle",
          variantId: "var-candle",
          productName: "Candle Lantern",
          variantLabel: "Standard",
          sku: "HCS-CANDLE",
          price: 1900,
          onSale: true,
        },
      ],
    ]);
    const available = new Map<string, number>([
      ["var-mug-450", 5],
      ["var-candle", 5],
    ]);

    const cart = checkCart(
      [
        { variantId: "var-mug-450", quantity: 2 },
        { variantId: "var-candle", quantity: 1 },
      ],
      variants,
      available,
    );

    expect(cart).toEqual({
      lines: [
        {
          productId: "prod-mug",
          variantId: "var-mug-450",
          name: "Titanium Mug",
          variantLabel: "450ml",
          sku: "HCS-MUG-450",
          price: 2400,
          quantity: 2,
          lineTotal: 4800,
          problem: null,
        },
        {
          productId: "prod-candle",
          variantId: "var-candle",
          name: "Candle Lantern",
          variantLabel: "Standard",
          sku: "HCS-CANDLE",
          price: 1900,
          quantity: 1,
          lineTotal: 1900,
          problem: null,
        },
      ],
      subtotal: 6700,
      canCheckOut: true,
    });
  });

  it("A variant that doesn't exist or is off sale is marked no longer available and left out of the subtotal", () => {
    const variants = new Map<string, CartVariant>([
      ["var-gone", { exists: false }],
      [
        "var-off",
        {
          exists: true,
          productId: "prod-off",
          variantId: "var-off",
          productName: "Old Stove",
          variantLabel: "Standard",
          sku: "HCS-OFF",
          price: 3200,
          onSale: false,
        },
      ],
      [
        "var-mug",
        {
          exists: true,
          productId: "prod-mug",
          variantId: "var-mug",
          productName: "Titanium Mug",
          variantLabel: "450ml",
          sku: "HCS-MUG-450",
          price: 2400,
          onSale: true,
        },
      ],
    ]);
    const available = new Map<string, number>([
      ["var-gone", 0],
      ["var-off", 3],
      ["var-mug", 5],
    ]);

    const cart = checkCart(
      [
        { variantId: "var-gone", quantity: 1 },
        { variantId: "var-off", quantity: 2 },
        { variantId: "var-mug", quantity: 1 },
      ],
      variants,
      available,
    );

    expect(cart.lines).toEqual([
      {
        productId: "",
        variantId: "var-gone",
        name: "",
        variantLabel: "",
        sku: "",
        price: 0,
        quantity: 1,
        lineTotal: 0,
        problem: { kind: "no-longer-available" },
      },
      {
        productId: "prod-off",
        variantId: "var-off",
        name: "Old Stove",
        variantLabel: "Standard",
        sku: "HCS-OFF",
        price: 3200,
        quantity: 2,
        lineTotal: 0,
        problem: { kind: "no-longer-available" },
      },
      {
        productId: "prod-mug",
        variantId: "var-mug",
        name: "Titanium Mug",
        variantLabel: "450ml",
        sku: "HCS-MUG-450",
        price: 2400,
        quantity: 1,
        lineTotal: 2400,
        problem: null,
      },
    ]);
    expect(cart.subtotal).toBe(2400);
    expect(cart.canCheckOut).toBe(false);
  });

  it("A line over the available count is marked with the count, and a line at 0 available as out of stock", () => {
    const variants = new Map<string, CartVariant>([
      [
        "var-short",
        {
          exists: true,
          productId: "prod-short",
          variantId: "var-short",
          productName: "Titanium Mug",
          variantLabel: "450ml",
          sku: "HCS-SHORT",
          price: 2400,
          onSale: true,
        },
      ],
      [
        "var-zero",
        {
          exists: true,
          productId: "prod-zero",
          variantId: "var-zero",
          productName: "Candle Lantern",
          variantLabel: "Standard",
          sku: "HCS-ZERO",
          price: 1900,
          onSale: true,
        },
      ],
    ]);
    const available = new Map<string, number>([
      ["var-short", 1],
      ["var-zero", 0],
    ]);

    const cart = checkCart(
      [
        { variantId: "var-short", quantity: 2 },
        { variantId: "var-zero", quantity: 1 },
      ],
      variants,
      available,
    );

    expect(cart.lines[0]?.problem).toEqual({ kind: "only-available", available: 1 });
    expect(cart.lines[1]?.problem).toEqual({ kind: "out-of-stock" });
    expect(cart.canCheckOut).toBe(false);
  });

  it("An empty cart, a cart with a problem, and a subtotal of ¥100,000,000 can't check out; ¥99,999,999 can", () => {
    expect(checkCart([], new Map(), new Map())).toEqual({ lines: [], subtotal: 0, canCheckOut: false });

    const maxVariants = new Map<string, CartVariant>([
      [
        "var-max",
        {
          exists: true,
          productId: "prod-max",
          variantId: "var-max",
          productName: "Expedition Tent",
          variantLabel: "Standard",
          sku: "HCS-MAX",
          price: 99_999_999,
          onSale: true,
        },
      ],
    ]);
    const overVariants = new Map<string, CartVariant>([
      [
        "var-over",
        {
          exists: true,
          productId: "prod-over",
          variantId: "var-over",
          productName: "Expedition Tent",
          variantLabel: "Standard",
          sku: "HCS-OVER",
          price: 100_000_000,
          onSale: true,
        },
      ],
    ]);
    const available = new Map<string, number>([
      ["var-max", 1],
      ["var-over", 1],
    ]);

    expect(checkCart([{ variantId: "var-max", quantity: 1 }], maxVariants, available).canCheckOut).toBe(true);
    expect(checkCart([{ variantId: "var-over", quantity: 1 }], overVariants, available).canCheckOut).toBe(false);
  });

  it("Throws when variants or available is missing a line's variant id", () => {
    const variants = new Map<string, CartVariant>([
      [
        "var-mug",
        {
          exists: true,
          productId: "prod-mug",
          variantId: "var-mug",
          productName: "Titanium Mug",
          variantLabel: "450ml",
          sku: "HCS-MUG",
          price: 2400,
          onSale: true,
        },
      ],
    ]);
    expect(() => checkCart([{ variantId: "var-mug", quantity: 1 }], new Map(), new Map([["var-mug", 1]]))).toThrow();
    expect(() => checkCart([{ variantId: "var-mug", quantity: 1 }], variants, new Map())).toThrow();
  });
});
