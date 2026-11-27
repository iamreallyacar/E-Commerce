import { describe, expect, it } from "vitest";
import { comparableEmail, isEmailShaped } from "./email";

describe("email", () => {
  it('makes " Jo@Example.com " and "jo@example.com" the same comparable email', () => {
    expect(comparableEmail(" Jo@Example.com ")).toBe(comparableEmail("jo@example.com"));
    expect(comparableEmail(" Jo@Example.com ")).toBe("jo@example.com");
  });

  it("fails badly formed emails and passes jo@example.com", () => {
    for (const badlyFormed of ["jo@", "jo@example", "@example.com", "jo@@example.com", "", "jo lee@example.com"]) {
      expect(isEmailShaped(badlyFormed), badlyFormed).toBe(false);
    }
    expect(isEmailShaped("jo@example.com")).toBe(true);
  });

  it("passes an email of 254 characters and fails one of 255", () => {
    const domain = "@example.com";
    expect(isEmailShaped("j".repeat(254 - domain.length) + domain)).toBe(true);
    expect(isEmailShaped("j".repeat(255 - domain.length) + domain)).toBe(false);
  });
});
