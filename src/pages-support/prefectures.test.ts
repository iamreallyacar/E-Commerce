import { describe, expect, it } from "vitest";
import { PREFECTURES } from "./prefectures";

describe("prefectures", () => {
  it("There are exactly 47 prefectures, with no duplicates", () => {
    expect(PREFECTURES).toHaveLength(47);
    expect(new Set(PREFECTURES).size).toBe(47);
  });
});
