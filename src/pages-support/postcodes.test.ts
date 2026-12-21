import { describe, expect, it } from "vitest";
import { lookupJapanesePostcode, normalizePostcode } from "./postcodes";

describe("Japanese postcode offline lookup", () => {
  it("normalizes 7-digit postcodes with or without hyphen", () => {
    expect(normalizePostcode("401-0301")).toBe("401-0301");
    expect(normalizePostcode("4010301")).toBe("401-0301");
    expect(normalizePostcode("  1000001  ")).toBe("100-0001");
    expect(normalizePostcode("12345")).toBeNull();
    expect(normalizePostcode("abc-defg")).toBeNull();
  });

  it("finds known postcodes with prefecture, city, and street prefix", () => {
    expect(lookupJapanesePostcode("4010301")).toEqual({
      status: "found",
      postcode: "401-0301",
      prefecture: "Yamanashi",
      city: "Minamitsuru-gun Fujikawaguchiko-machi",
      streetPrefix: "Funatsu",
    });

    expect(lookupJapanesePostcode("100-0001")).toEqual({
      status: "found",
      postcode: "100-0001",
      prefecture: "Tokyo",
      city: "Chiyoda-ku",
      streetPrefix: "Chiyoda",
    });
  });

  it("returns not_found for valid 7-digit postcodes not in the local directory", () => {
    expect(lookupJapanesePostcode("999-9999")).toEqual({
      status: "not_found",
      postcode: "999-9999",
    });
  });

  it("returns invalid for malformed postcodes", () => {
    expect(lookupJapanesePostcode("401-03")).toEqual({ status: "invalid" });
    expect(lookupJapanesePostcode("")).toEqual({ status: "invalid" });
  });
});
