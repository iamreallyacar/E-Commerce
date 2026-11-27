import { describe, expect, it } from "vitest";
import { hashPassword, isPasswordRight } from "./passwords";

describe("passwords", () => {
  it("checks a hash true for its password and false for one differing only in its 128th character", async () => {
    const password = "p".repeat(127) + "a";
    const almost = "p".repeat(127) + "b";
    const passwordHash = await hashPassword(password);
    expect(await isPasswordRight(password, passwordHash)).toBe(true);
    expect(await isPasswordRight(almost, passwordHash)).toBe(false);
  });
});
