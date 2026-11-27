import { describe, expect, it } from "vitest";
import { countAvailable } from "./availability";

describe("availability", () => {
  it("available is stock minus other customers' holds", () => {
    expect(countAvailable(10, [{ customerId: "acct-other", units: 3 }], "acct-me")).toBe(7);
  });

  it("counts a customer's own held units as available to them", () => {
    const holds = [
      { customerId: "acct-me", units: 2 },
      { customerId: "acct-other", units: 3 },
    ];
    expect(countAvailable(10, holds, "acct-me")).toBe(7);
  });

  it("never goes below 0", () => {
    expect(countAvailable(2, [{ customerId: "acct-other", units: 5 }], "acct-me")).toBe(0);
  });

  it("counts every hold when there is no customer", () => {
    const holds = [
      { customerId: "acct-a", units: 2 },
      { customerId: "acct-b", units: 3 },
    ];
    expect(countAvailable(10, holds, null)).toBe(5);
  });
});
