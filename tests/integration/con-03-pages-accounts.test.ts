import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { accountForToken, logIn, logOut, registerCustomer, updateProfile, type AccountView } from "@/accounts";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, resetTestClock, setTestClock } from "@/environment";
import { DEMO_CUSTOMER, FUNATSU_ADDRESS } from "../support/starting-data";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const ONE_MINUTE_MS = 60 * 1000;

const DEMO_CUSTOMER_VIEW: AccountView = {
  id: DEMO_CUSTOMER.id,
  name: DEMO_CUSTOMER.name,
  email: DEMO_CUSTOMER.email,
  role: "customer",
  savedAddress: null,
};

async function demoCustomerToken(): Promise<string> {
  const outcome = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  if (!outcome.ok) {
    throw new Error(`the demo customer couldn't log in: ${outcome.refusal}`);
  }
  return outcome.token;
}

describe("CON-3 Pages → Accounts", () => {
  beforeEach(async () => {
    resetTestClock();
    await database().loginLockout.deleteMany();
    await resetToStartingData();
  });

  afterEach(() => {
    resetTestClock();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("login with the demo customer's email and password returns the account with a login token ending 7 days later, and no password or hash", async () => {
    const before = Date.now();
    const outcome = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    const after = Date.now();

    if (!outcome.ok) {
      throw new Error(`login was refused: ${outcome.refusal}`);
    }
    expect(outcome.account).toEqual(DEMO_CUSTOMER_VIEW);
    expect(outcome.token).not.toBe("");
    expect(outcome.endsAt.getTime()).toBeGreaterThanOrEqual(before + SEVEN_DAYS_MS);
    expect(outcome.endsAt.getTime()).toBeLessThanOrEqual(after + SEVEN_DAYS_MS);
    const { passwordHash } = await database().account.findUniqueOrThrow({ where: { id: DEMO_CUSTOMER.id } });
    const answer = JSON.stringify(outcome);
    expect(answer).not.toContain(DEMO_CUSTOMER.password);
    expect(answer).not.toContain(passwordHash);
  });

  it("login with the demo customer's email and a wrong password is refused as email or password wrong", async () => {
    expect(await logIn(DEMO_CUSTOMER.email, "wrong-pass-1")).toEqual({ ok: false, refusal: "email-or-password-wrong" });
  });

  it("looking up the token from a login returns the demo customer's name, email, role and saved address", async () => {
    const token = await demoCustomerToken();
    expect(await accountForToken(token)).toEqual(DEMO_CUSTOMER_VIEW);
  });

  it("looking up an unknown token is refused as token unknown or ended", async () => {
    await demoCustomerToken();
    expect(await accountForToken("no-such-token")).toBeNull();
  });

  it("login with the demo customer's email in capitals and with spaces at both ends, and the right password, returns the demo customer", async () => {
    const outcome = await logIn(` ${DEMO_CUSTOMER.email.toUpperCase()} `, DEMO_CUSTOMER.password);
    expect(outcome.ok && outcome.account).toEqual(DEMO_CUSTOMER_VIEW);
  });

  it("login with \"jo@\", and with nobody@example.com and the demo customer's password, is refused as email or password wrong", async () => {
    expect(await logIn("jo@", DEMO_CUSTOMER.password)).toEqual({ ok: false, refusal: "email-or-password-wrong" });
    expect(await logIn("nobody@example.com", DEMO_CUSTOMER.password)).toEqual({ ok: false, refusal: "email-or-password-wrong" });
  });

  it("looking up a token whose stored end has been moved into the past is refused as token unknown or ended", async () => {
    const token = await demoCustomerToken();
    await database().login.updateMany({ where: { accountId: DEMO_CUSTOMER.id }, data: { endsAt: new Date(Date.now() - 1000) } });
    expect(await accountForToken(token)).toBeNull();
  });

  it("registering with name, email and password creates a customer account and returns it with a login token ending 7 days later, and no password or hash", async () => {
    const start = new Date("2026-12-01T10:00:00Z");
    setTestClock(start);
    const outcome = await registerCustomer("Jo Lee", "jo@example.com", "kettle-tea-42");
    if (!outcome.ok) {
      throw new Error(`registration was refused: ${outcome.refusal}`);
    }
    expect(outcome.account.name).toBe("Jo Lee");
    expect(outcome.account.email).toBe("jo@example.com");
    expect(outcome.account.role).toBe("customer");
    expect(outcome.account.savedAddress).toBeNull();
    expect(outcome.endsAt.getTime()).toBe(start.getTime() + SEVEN_DAYS_MS);
    const { passwordHash } = await database().account.findUniqueOrThrow({ where: { id: outcome.account.id } });
    const answer = JSON.stringify(outcome);
    expect(answer).not.toContain("kettle-tea-42");
    expect(answer).not.toContain(passwordHash);
  });

  it("registering with an email already in use (ignoring capitals and spaces) is refused as email already in use and creates no account", async () => {
    const first = await registerCustomer("Jo Lee", "jo@example.com", "kettle-tea-42");
    expect(first.ok).toBe(true);
    const beforeCount = await database().account.count();
    const second = await registerCustomer("Other", "  JO@Example.com  ", "another-pass-9");
    expect(second).toEqual({ ok: false, refusal: "email-in-use" });
    expect(await database().account.count()).toBe(beforeCount);
  });

  it("ending a login token deletes it so looking up that token afterwards is refused as token unknown or ended", async () => {
    const token = await demoCustomerToken();
    expect(await accountForToken(token)).toEqual(DEMO_CUSTOMER_VIEW);
    await logOut(token);
    expect(await accountForToken(token)).toBeNull();
  });

  it("ending an unknown login token succeeds without error", async () => {
    await expect(logOut("unknown-token-value")).resolves.toBeUndefined();
  });

  it("logging in after 10 failed attempts for the same email (ignoring capitals) from the same network address within 15 minutes is refused as too many attempts with the minutes left, even with the right password", async () => {
    const start = new Date("2026-12-01T10:00:00Z");
    setTestClock(start);
    for (let i = 0; i < 5; i++) {
      expect(await logIn(DEMO_CUSTOMER.email.toUpperCase(), "wrong-pass-1", "10.0.0.1")).toEqual({
        ok: false,
        refusal: "email-or-password-wrong",
      });
    }
    for (let i = 0; i < 4; i++) {
      expect(await logIn(DEMO_CUSTOMER.email, "wrong-pass-1", "10.0.0.1")).toEqual({
        ok: false,
        refusal: "email-or-password-wrong",
      });
    }
    expect(await logIn(DEMO_CUSTOMER.email, "wrong-pass-1", "10.0.0.1")).toEqual({
      ok: false,
      refusal: "too-many-attempts",
      retryAfterMinutes: 15,
    });
    setTestClock(new Date(start.getTime() + 4 * ONE_MINUTE_MS));
    expect(await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password, "10.0.0.1")).toEqual({
      ok: false,
      refusal: "too-many-attempts",
      retryAfterMinutes: 11,
    });
  });

  it("a lockout on one network address does not block logging in from a different network address, and ends 15 minutes after the 10th failure", async () => {
    const start = new Date("2026-12-01T10:00:00Z");
    setTestClock(start);
    for (let i = 0; i < 10; i++) {
      await logIn(DEMO_CUSTOMER.email, "wrong-pass-1", "10.0.0.2");
    }
    const otherIp = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password, "10.0.0.3");
    expect(otherIp.ok).toBe(true);

    setTestClock(new Date(start.getTime() + 15 * ONE_MINUTE_MS + 1000));
    const afterExpiry = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password, "10.0.0.2");
    expect(afterExpiry.ok).toBe(true);
  });

  it("a successful login clears the failed-login count for that email and network address", async () => {
    const start = new Date("2026-12-01T10:00:00Z");
    setTestClock(start);
    for (let i = 0; i < 9; i++) {
      await logIn(DEMO_CUSTOMER.email, "wrong-pass-1", "10.0.0.4");
    }
    const success = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password, "10.0.0.4");
    expect(success.ok).toBe(true);
    expect(await logIn(DEMO_CUSTOMER.email, "wrong-pass-1", "10.0.0.4")).toEqual({
      ok: false,
      refusal: "email-or-password-wrong",
    });
  });

  it("10 failed logins for an email with no account from one network address are refused as too many attempts with the minutes left, the same as for an existing account", async () => {
    const start = new Date("2026-12-01T10:00:00Z");
    setTestClock(start);
    for (let i = 0; i < 9; i++) {
      expect(await logIn("nobody@example.com", "wrong-pass-1", "10.0.0.5")).toEqual({
        ok: false,
        refusal: "email-or-password-wrong",
      });
    }
    expect(await logIn("nobody@example.com", "wrong-pass-1", "10.0.0.5")).toEqual({
      ok: false,
      refusal: "too-many-attempts",
      retryAfterMinutes: 15,
    });
  });

  it("10 concurrent failed logins from the same network address trigger the lockout without losing counts", async () => {
    const start = new Date("2026-12-01T10:00:00Z");
    setTestClock(start);
    const results = await Promise.all(
      Array.from({ length: 10 }, () => logIn("concurrent@example.com", "wrong-pass-1", "10.0.0.6")),
    );
    const lockedCount = results.filter((outcome) => !outcome.ok && outcome.refusal === "too-many-attempts").length;
    expect(lockedCount).toBeGreaterThanOrEqual(1);
    expect(await logIn("concurrent@example.com", "wrong-pass-1", "10.0.0.6")).toEqual({
      ok: false,
      refusal: "too-many-attempts",
      retryAfterMinutes: 15,
    });
  });

  it("saving profile changes updates the customer's name and saved address, or clears the saved address when empty, and returns the saved profile with no password or hash", async () => {
    const saved = await updateProfile(DEMO_CUSTOMER.id, "Kenji Updated", {
      postcode: FUNATSU_ADDRESS.postcode,
      prefecture: FUNATSU_ADDRESS.prefecture,
      city: FUNATSU_ADDRESS.city,
      street: FUNATSU_ADDRESS.street,
      building: null,
    });
    if (!saved.ok) {
      throw new Error(`profile save refused: ${saved.refusal}`);
    }
    expect(saved.account.name).toBe("Kenji Updated");
    expect(saved.account.savedAddress).toEqual({
      postcode: FUNATSU_ADDRESS.postcode,
      prefecture: FUNATSU_ADDRESS.prefecture,
      city: FUNATSU_ADDRESS.city,
      street: FUNATSU_ADDRESS.street,
      building: null,
    });
    const { passwordHash } = await database().account.findUniqueOrThrow({ where: { id: DEMO_CUSTOMER.id } });
    expect(JSON.stringify(saved)).not.toContain(passwordHash);

    const cleared = await updateProfile(DEMO_CUSTOMER.id, "Kenji Cleared", null);
    expect(cleared.ok && cleared.account.savedAddress).toBeNull();
  });

  it("deterministic fuzz test: lockout and session expiry invariants hold under randomized interleaved attempts and clock advances", async () => {
    let seed = 424242;
    const nextRand = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };

    let currentMs = new Date("2026-12-01T00:00:00Z").getTime();
    setTestClock(new Date(currentMs));

    const ips = ["10.9.0.1", "10.9.0.2"];
    const model = new Map<string, { count: number; windowStart: number; lockedUntil: number | null }>();
    const activeTokens: { token: string; endsAt: number }[] = [];

    for (let step = 0; step < 35; step++) {
      currentMs += Math.floor(nextRand() * 6 * ONE_MINUTE_MS);
      setTestClock(new Date(currentMs));

      const ip = ips[Math.floor(nextRand() * ips.length)] ?? "10.9.0.1";
      const useCorrectPassword = nextRand() < 0.25;
      const state = model.get(ip);

      const outcome = await logIn(DEMO_CUSTOMER.email, useCorrectPassword ? DEMO_CUSTOMER.password : "wrong-pass", ip);

      if (state !== undefined && state.lockedUntil !== null && state.lockedUntil > currentMs) {
        expect(outcome.ok).toBe(false);
        if (!outcome.ok) {
          expect(outcome.refusal).toBe("too-many-attempts");
        }
      } else if (useCorrectPassword) {
        expect(outcome.ok).toBe(true);
        model.delete(ip);
        if (outcome.ok) {
          activeTokens.push({ token: outcome.token, endsAt: outcome.endsAt.getTime() });
        }
      } else {
        const expired =
          state === undefined ||
          (state.lockedUntil !== null && state.lockedUntil <= currentMs) ||
          currentMs - state.windowStart >= 15 * ONE_MINUTE_MS;
        const nextCount = expired ? 1 : state.count + 1;
        const nextWindowStart = expired ? currentMs : state.windowStart;
        const nextLockedUntil = nextCount >= 10 ? currentMs + 15 * ONE_MINUTE_MS : null;
        model.set(ip, { count: nextCount, windowStart: nextWindowStart, lockedUntil: nextLockedUntil });
        expect(outcome.ok).toBe(false);
        if (!outcome.ok) {
          expect(outcome.refusal).toBe(nextLockedUntil !== null ? "too-many-attempts" : "email-or-password-wrong");
        }
      }

      for (const entry of activeTokens) {
        const viewer = await accountForToken(entry.token);
        if (entry.endsAt <= currentMs) {
          expect(viewer).toBeNull();
        } else {
          expect(viewer?.id).toBe(DEMO_CUSTOMER.id);
        }
      }
    }
  });
});
