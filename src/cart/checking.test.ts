import { describe, expect, it } from "vitest";
import type { CartProduct } from "@/catalogue";
import { checkCart } from "./checking";

describe("checking", () => {
  it("Line totals and the subtotal are quantity times Catalogue's current price", () => {
    const products = new Map<string, CartProduct>([
      ["prod-mug", { exists: true, name: "Titanium Mug", price: 2400, onSale: true }],
      ["prod-candle", { exists: true, name: "Candle Lantern", price: 1900, onSale: true }],
    ]);
    const available = new Map<string, number>([
      ["prod-mug", 5],
      ["prod-candle", 5],
    ]);

    const cart = checkCart(
      [
        { productId: "prod-mug", quantity: 2 },
        { productId: "prod-candle", quantity: 1 },
      ],
      products,
      available,
    );

    expect(cart).toEqual({
      lines: [
        { productId: "prod-mug", name: "Titanium Mug", price: 2400, quantity: 2, lineTotal: 4800, problem: null },
        { productId: "prod-candle", name: "Candle Lantern", price: 1900, quantity: 1, lineTotal: 1900, problem: null },
      ],
      subtotal: 6700,
      canCheckOut: true,
    });
  });

  it("A product that doesn't exist or is off sale is marked no longer available and left out of the subtotal", () => {
    const products = new Map<string, CartProduct>([
      ["prod-gone", { exists: false }],
      ["prod-off", { exists: true, name: "Old Stove", price: 3200, onSale: false }],
      ["prod-mug", { exists: true, name: "Titanium Mug", price: 2400, onSale: true }],
    ]);
    const available = new Map<string, number>([
      ["prod-gone", 0],
      ["prod-off", 3],
      ["prod-mug", 5],
    ]);

    const cart = checkCart(
      [
        { productId: "prod-gone", quantity: 1 },
        { productId: "prod-off", quantity: 2 },
        { productId: "prod-mug", quantity: 1 },
      ],
      products,
      available,
    );

    expect(cart.lines).toEqual([
      { productId: "prod-gone", name: "", price: 0, quantity: 1, lineTotal: 0, problem: { kind: "no-longer-available" } },
      { productId: "prod-off", name: "Old Stove", price: 3200, quantity: 2, lineTotal: 0, problem: { kind: "no-longer-available" } },
      { productId: "prod-mug", name: "Titanium Mug", price: 2400, quantity: 1, lineTotal: 2400, problem: null },
    ]);
    expect(cart.subtotal).toBe(2400);
    expect(cart.canCheckOut).toBe(false);
  });

  it("A line over the available count is marked with the count, and a line at 0 available as out of stock", () => {
    const products = new Map<string, CartProduct>([
      ["prod-short", { exists: true, name: "Titanium Mug", price: 2400, onSale: true }],
      ["prod-zero", { exists: true, name: "Candle Lantern", price: 1900, onSale: true }],
    ]);
    const available = new Map<string, number>([
      ["prod-short", 1],
      ["prod-zero", 0],
    ]);

    const cart = checkCart(
      [
        { productId: "prod-short", quantity: 2 },
        { productId: "prod-zero", quantity: 1 },
      ],
      products,
      available,
    );

    expect(cart.lines[0]?.problem).toEqual({ kind: "only-available", available: 1 });
    expect(cart.lines[1]?.problem).toEqual({ kind: "out-of-stock" });
    expect(cart.canCheckOut).toBe(false);
  });

  it("An empty cart, a cart with a problem, and a subtotal of ¥100,000,000 can't check out; ¥99,999,999 can", () => {
    expect(checkCart([], new Map(), new Map())).toEqual({ lines: [], subtotal: 0, canCheckOut: false });

    const maxProducts = new Map<string, CartProduct>([
      ["prod-max", { exists: true, name: "Expedition Tent", price: 99_999_999, onSale: true }],
    ]);
    const overProducts = new Map<string, CartProduct>([
      ["prod-over", { exists: true, name: "Expedition Tent", price: 100_000_000, onSale: true }],
    ]);
    const available = new Map<string, number>([
      ["prod-max", 1],
      ["prod-over", 1],
    ]);

    expect(checkCart([{ productId: "prod-max", quantity: 1 }], maxProducts, available).canCheckOut).toBe(true);
    expect(checkCart([{ productId: "prod-over", quantity: 1 }], overProducts, available).canCheckOut).toBe(false);
  });

  it("Throws when products or available is missing a line's product id", () => {
    const products = new Map<string, CartProduct>([
      ["prod-mug", { exists: true, name: "Titanium Mug", price: 2400, onSale: true }],
    ]);
    expect(() => checkCart([{ productId: "prod-mug", quantity: 1 }], new Map(), new Map([["prod-mug", 1]]))).toThrow();
    expect(() => checkCart([{ productId: "prod-mug", quantity: 1 }], products, new Map())).toThrow();
  });
});
