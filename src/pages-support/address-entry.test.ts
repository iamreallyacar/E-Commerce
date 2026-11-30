import { describe, expect, it } from "vitest";
import { parseAddress } from "./address-entry";

const VALID_RAW = {
  postcode: "401-0301",
  prefecture: "Yamanashi",
  city: "Fujikawaguchiko",
  street: "Funatsu 1-2-3",
  building: "",
};

describe("address entry", () => {
  it("A postcode of 4010301 or 401-0301 is accepted and kept as 401-0301", () => {
    expect(parseAddress({ ...VALID_RAW, postcode: "4010301" })).toEqual({
      ok: true,
      address: {
        postcode: "401-0301",
        prefecture: "Yamanashi",
        city: "Fujikawaguchiko",
        street: "Funatsu 1-2-3",
        building: null,
      },
    });
    expect(parseAddress({ ...VALID_RAW, postcode: " 401-0301 " })).toEqual({
      ok: true,
      address: {
        postcode: "401-0301",
        prefecture: "Yamanashi",
        city: "Fujikawaguchiko",
        street: "Funatsu 1-2-3",
        building: null,
      },
    });
  });

  it('An empty postcode gives "Enter a postcode." and "12" gives "A postcode has 7 digits, like 401-0301."', () => {
    const emptyOutcome = parseAddress({ ...VALID_RAW, postcode: "" });
    expect(emptyOutcome.ok).toBe(false);
    if (!emptyOutcome.ok) {
      expect(emptyOutcome.errors.postcode).toBe("Enter a postcode.");
    }

    const shortOutcome = parseAddress({ ...VALID_RAW, postcode: "12" });
    expect(shortOutcome.ok).toBe(false);
    if (!shortOutcome.ok) {
      expect(shortOutcome.errors.postcode).toBe("A postcode has 7 digits, like 401-0301.");
    }
  });

  it('A prefecture not among the 47 gives "Choose a prefecture."', () => {
    const outcome = parseAddress({ ...VALID_RAW, prefecture: "Atlantis" });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.errors.prefecture).toBe("Choose a prefecture.");
    }
  });

  it('Building and room is accepted at 100 characters and refused at 101 with "Building and room can be at most 100 characters."', () => {
    const at100 = "A".repeat(100);
    expect(parseAddress({ ...VALID_RAW, building: at100 })).toEqual({
      ok: true,
      address: {
        postcode: "401-0301",
        prefecture: "Yamanashi",
        city: "Fujikawaguchiko",
        street: "Funatsu 1-2-3",
        building: at100,
      },
    });

    const over100 = parseAddress({ ...VALID_RAW, building: "A".repeat(101) });
    expect(over100.ok).toBe(false);
    if (!over100.ok) {
      expect(over100.errors.building).toBe("Building and room can be at most 100 characters.");
    }
  });
});
