import { describe, expect, it } from "vitest";
import { shownAddress, yen } from "./showing";

// Written by its code point, so a fullwidth ￥ can't pass for it by looking the same.
const YEN_SIGN = String.fromCodePoint(0xa5);

describe("showing", () => {
  it("shows 2400 as ¥2,400, 50 as ¥50 and 99999999 as ¥99,999,999, with the ¥ as U+00A5", () => {
    expect(yen(2400)).toBe(`${YEN_SIGN}2,400`);
    expect(yen(50)).toBe(`${YEN_SIGN}50`);
    expect(yen(99_999_999)).toBe(`${YEN_SIGN}99,999,999`);
  });

  it("An address is shown as 〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3, with the building and room after the street when there is one", () => {
    expect(
      shownAddress({
        postcode: "401-0301",
        prefecture: "Yamanashi",
        city: "Fujikawaguchiko",
        street: "Funatsu 1-2-3",
        building: null,
      }),
    ).toBe("〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3");
    expect(
      shownAddress({
        postcode: "401-0301",
        prefecture: "Yamanashi",
        city: "Fujikawaguchiko",
        street: "Funatsu 1-2-3",
        building: "Room 201",
      }),
    ).toBe("〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3, Room 201");
  });
});
