import { describe, expect, it } from "vitest";
import { generateOrderNumber } from "./order-numbers";

describe("order numbers", () => {
  it("1,000 numbers all match HCS- and 6 allowed characters", () => {
    for (let index = 0; index < 1000; index++) {
      expect(generateOrderNumber()).toMatch(/^HCS-[2-9A-HJ-NP-Z]{6}$/);
    }
  });

  it("No number contains I, O, 0 or 1", () => {
    for (let index = 0; index < 1000; index++) {
      const code = generateOrderNumber().slice(4);
      expect(code).not.toMatch(/[IO01]/);
    }
  });
});
