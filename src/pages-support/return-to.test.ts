import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./return-to";

describe("return to", () => {
  it('"/checkout" and "/orders/HCS-2A3B4C?session_id=cs_1" are kept; "https://evil.example", "//evil.example", "/\\evil.example", and empty become "/"', () => {
    expect(safeReturnPath("/checkout")).toBe("/checkout");
    expect(safeReturnPath("/orders/HCS-2A3B4C?session_id=cs_1")).toBe("/orders/HCS-2A3B4C?session_id=cs_1");
    expect(safeReturnPath("https://evil.example")).toBe("/");
    expect(safeReturnPath("//evil.example")).toBe("/");
    expect(safeReturnPath("/\\evil.example")).toBe("/");
    expect(safeReturnPath("")).toBe("/");
    expect(safeReturnPath(undefined)).toBe("/");
  });

  it('a repeated query parameter (array) becomes "/" instead of throwing', () => {
    expect(safeReturnPath(["/checkout", "/cart"])).toBe("/");
  });
});
