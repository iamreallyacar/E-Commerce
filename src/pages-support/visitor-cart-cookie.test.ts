import { describe, expect, it } from "vitest";
import { parseVisitorCartCookie, serializeVisitorCartCookie, visitorCartCookieOptions } from "./visitor-cart-cookie";

describe("visitor-cart-cookie", () => {
  it("parses valid lines, merges duplicates, and ignores tampered fields like price", () => {
    const raw = JSON.stringify([
      { productId: "prod-1", quantity: 1, price: 1 },
      { productId: "prod-1", quantity: 2, price: 0 },
      { productId: "prod-2", quantity: 3 },
    ]);
    expect(parseVisitorCartCookie(raw)).toEqual([
      { productId: "prod-1", quantity: 3 },
      { productId: "prod-2", quantity: 3 },
    ]);
  });

  it("drops malformed JSON and invalid quantities or product ids", () => {
    expect(parseVisitorCartCookie(undefined)).toEqual([]);
    expect(parseVisitorCartCookie("")).toEqual([]);
    expect(parseVisitorCartCookie("not-json")).toEqual([]);
    expect(parseVisitorCartCookie('{"productId":"prod-1","quantity":1}')).toEqual([]);
    expect(
      parseVisitorCartCookie(
        JSON.stringify([
          { productId: "", quantity: 1 },
          { productId: "prod-zero", quantity: 0 },
          { productId: "prod-neg", quantity: -2 },
          { productId: "prod-float", quantity: 1.5 },
          { productId: "prod-str", quantity: "2" },
          { productId: "prod-ok", quantity: 2 },
        ]),
      ),
    ).toEqual([{ productId: "prod-ok", quantity: 2 }]);
  });

  it("serializes only productId and positive integer quantity", () => {
    const serialized = serializeVisitorCartCookie([
      { productId: "prod-1", quantity: 2 },
      { productId: "prod-bad", quantity: 0 },
    ]);
    expect(JSON.parse(serialized)).toEqual([{ productId: "prod-1", quantity: 2 }]);
  });

  it("drops quantities above INT4 max and clamps summed duplicates to INT4 max", () => {
    const raw = JSON.stringify([
      { productId: "prod-huge", quantity: 2_147_483_648 },
      { productId: "prod-sum", quantity: 2_000_000_000 },
      { productId: "prod-sum", quantity: 2_000_000_000 },
    ]);
    expect(parseVisitorCartCookie(raw)).toEqual([{ productId: "prod-sum", quantity: 2_147_483_647 }]);
  });

  it("sets secure flag based on public address scheme", () => {
    expect(visitorCartCookieOptions("https://shop.example.com").secure).toBe(true);
    expect(visitorCartCookieOptions("http://127.0.0.1:3000").secure).toBe(false);
  });
});
