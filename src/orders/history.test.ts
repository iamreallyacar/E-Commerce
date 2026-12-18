import { describe, expect, it } from "vitest";
import { isAllowedStatusTransition } from "./history";
import type { OrderStatus } from "./types";

describe("isAllowedStatusTransition", () => {
  const allStatuses: OrderStatus[] = ["pending", "paid", "shipped", "delivered", "cancelled"];

  it("allows only paid -> shipped and shipped -> delivered", () => {
    for (const from of allStatuses) {
      for (const to of allStatuses) {
        const expected =
          (from === "paid" && to === "shipped") || (from === "shipped" && to === "delivered");
        expect(isAllowedStatusTransition(from, to)).toBe(expected);
      }
    }
  });
});
