import { describe, expect, it } from "vitest";
import { loginEnd } from "./logins";

describe("logins", () => {
  it("ends a login exactly 7 days after it starts", () => {
    const loggedInAt = new Date("2026-11-27T10:15:30.250+09:00");
    expect(loginEnd(loggedInAt)).toEqual(new Date("2026-12-04T10:15:30.250+09:00"));
  });
});
