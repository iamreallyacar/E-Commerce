import { describe, expect, it } from "vitest";
import { loginCookieOptions } from "./login-cookie";

describe("login cookie", () => {
  it("is Secure on an https:// address and not on http://localhost:3100, and otherwise HttpOnly, SameSite=Lax, Path / and ending at the login's end", () => {
    const endsAt = new Date("2026-12-04T10:00:00+09:00");
    const common = { httpOnly: true, sameSite: "lax", path: "/", expires: endsAt };
    expect(loginCookieOptions("https://store.example", endsAt)).toEqual({ ...common, secure: true });
    expect(loginCookieOptions("http://localhost:3100", endsAt)).toEqual({ ...common, secure: false });
  });
});
