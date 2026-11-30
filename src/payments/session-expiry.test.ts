import { describe, expect, it } from "vitest";
import { sessionExpiry } from "./session-expiry";

describe("session expiry", () => {
  it("An end 30 minutes after now gives an expiry 30 minutes 30 seconds after now", () => {
    const createdAt = new Date("2026-11-30T10:00:00.000Z");
    const endsAt = new Date(createdAt.getTime() + 30 * 60 * 1000);
    expect(sessionExpiry(endsAt, createdAt)).toBe(Math.ceil((createdAt.getTime() + (30 * 60 + 30) * 1000) / 1000));
  });

  it("An end 40 minutes after now gives that end", () => {
    const createdAt = new Date("2026-11-30T10:00:00.000Z");
    const endsAt = new Date(createdAt.getTime() + 40 * 60 * 1000);
    expect(sessionExpiry(endsAt, createdAt)).toBe(Math.ceil(endsAt.getTime() / 1000));
  });

  it("An end at a fraction of a second is rounded up to the next whole second", () => {
    const createdAt = new Date("2026-11-30T10:00:00.000Z");
    const endsAt = new Date(createdAt.getTime() + 40 * 60 * 1000 + 1);
    expect(sessionExpiry(endsAt, createdAt)).toBe(Math.ceil(endsAt.getTime() / 1000));
  });
});
