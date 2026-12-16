import { afterAll, afterEach, describe, expect, it } from "vitest";
import { accountForToken, logIn } from "@/accounts";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, resetTestClock, setTestClock } from "@/environment";
import { DEMO_CUSTOMER, DEMO_STAFF } from "../support/starting-data";

describe("CON-17 Demo → Accounts", () => {
  afterEach(() => {
    resetTestClock();
  });

  afterAll(async () => {
    await database().loginLockout.deleteMany();
    await disconnectDatabase();
  });

  it("loading the starting accounts replaces every account and ends every login, so the demo customer can log in and an earlier token is unknown", async () => {
    await database().loginLockout.deleteMany();
    await resetToStartingData();
    const earlier = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    if (!earlier.ok) {
      throw new Error(`the demo customer couldn't log in before the reset: ${earlier.refusal}`);
    }
    await database().account.create({
      data: { id: "acct-not-starting", name: "Not Starting", email: "not-starting@example.com", passwordHash: "not-a-hash", role: "customer" },
    });

    await resetToStartingData();

    expect(await accountForToken(earlier.token)).toBeNull();
    expect((await database().account.findMany({ select: { id: true }, orderBy: { id: "asc" } })).map((account) => account.id)).toEqual([
      DEMO_CUSTOMER.id,
      DEMO_STAFF.id,
    ]);
    const later = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    expect(later.ok && later.account.id).toBe(DEMO_CUSTOMER.id);
  });

  it("loading the starting accounts includes the demo staff account, which can log in with role staff", async () => {
    await database().loginLockout.deleteMany();
    await resetToStartingData();
    const outcome = await logIn(DEMO_STAFF.email, DEMO_STAFF.password);
    expect(outcome.ok && outcome.account.role).toBe("staff");
    expect(outcome.ok && outcome.account.id).toBe(DEMO_STAFF.id);
  });

  it("loading the starting accounts keeps failed-login counts, so a locked-out address stays locked out after a reset", async () => {
    await database().loginLockout.deleteMany();
    setTestClock(new Date("2026-12-01T10:00:00Z"));
    await resetToStartingData();
    for (let i = 0; i < 10; i++) {
      await logIn(DEMO_CUSTOMER.email, "wrong-pass-1", "10.0.1.9");
    }
    await resetToStartingData();
    expect(await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password, "10.0.1.9")).toEqual({
      ok: false,
      refusal: "too-many-attempts",
      retryAfterMinutes: 15,
    });
  });
});
