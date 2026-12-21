import { describe, expect, it } from "vitest";
import { parseVisitorCartCookie, serializeVisitorCartCookie, visitorCartCookieOptions } from "./visitor-cart-cookie";

describe("visitor-cart-cookie", () => {
  it("parses valid lines, merges duplicates, and ignores tampered fields like price", () => {
    const raw = JSON.stringify([
      { variantId: "var-1", quantity: 1, price: 1 },
      { variantId: "var-1", quantity: 2, price: 0 },
      { variantId: "var-2", quantity: 3 },
    ]);
    expect(parseVisitorCartCookie(raw)).toEqual([
      { variantId: "var-1", quantity: 3 },
      { variantId: "var-2", quantity: 3 },
    ]);
  });

  it("drops malformed JSON and invalid quantities or variant ids", () => {
    expect(parseVisitorCartCookie(undefined)).toEqual([]);
    expect(parseVisitorCartCookie("")).toEqual([]);
    expect(parseVisitorCartCookie("not-json")).toEqual([]);
    expect(parseVisitorCartCookie('{"variantId":"var-1","quantity":1}')).toEqual([]);
    expect(
      parseVisitorCartCookie(
        JSON.stringify([
          { variantId: "", quantity: 1 },
          { variantId: "var-zero", quantity: 0 },
          { variantId: "var-neg", quantity: -2 },
          { variantId: "var-float", quantity: 1.5 },
          { variantId: "var-str", quantity: "2" },
          { variantId: "var-ok", quantity: 2 },
        ]),
      ),
    ).toEqual([{ variantId: "var-ok", quantity: 2 }]);
  });

  it("serializes only variantId and positive integer quantity", () => {
    const serialized = serializeVisitorCartCookie([
      { variantId: "var-1", quantity: 2 },
      { variantId: "var-bad", quantity: 0 },
    ]);
    expect(JSON.parse(serialized)).toEqual([{ variantId: "var-1", quantity: 2 }]);
  });

  it("drops quantities above INT4 max and clamps summed duplicates to INT4 max", () => {
    const raw = JSON.stringify([
      { variantId: "var-huge", quantity: 2_147_483_648 },
      { variantId: "var-sum", quantity: 2_000_000_000 },
      { variantId: "var-sum", quantity: 2_000_000_000 },
    ]);
    expect(parseVisitorCartCookie(raw)).toEqual([{ variantId: "var-sum", quantity: 2_147_483_647 }]);
  });

  it("sets secure flag based on public address scheme", () => {
    expect(visitorCartCookieOptions("https://shop.example.com").secure).toBe(true);
    expect(visitorCartCookieOptions("http://127.0.0.1:3000").secure).toBe(false);
  });
});
