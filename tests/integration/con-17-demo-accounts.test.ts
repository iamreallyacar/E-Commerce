import { afterAll, describe, expect, it } from "vitest";
import { accountForToken, logIn } from "@/accounts";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { DEMO_CUSTOMER } from "../support/starting-data";

describe("CON-17 Demo → Accounts", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("loading the starting accounts replaces every account and ends every login, so the demo customer can log in and an earlier token is unknown", async () => {
    await resetToStartingData();
    const earlier = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    if (!earlier.ok) {
      throw new Error(`the demo customer couldn't log in before the reset: ${earlier.refusal}`);
    }
    // Committed before the reset starts, so code that only added accounts would leave it in place.
    await database().account.create({
      data: { id: "acct-not-starting", name: "Not Starting", email: "not-starting@example.com", passwordHash: "not-a-hash", role: "customer" },
    });

    await resetToStartingData();

    expect(await accountForToken(earlier.token)).toBeNull();
    expect((await database().account.findMany({ select: { id: true } })).map((account) => account.id)).toEqual([DEMO_CUSTOMER.id]);
    const later = await logIn(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    expect(later.ok && later.account.id).toBe(DEMO_CUSTOMER.id);
  });

  // Added for milestone 2 (Accounts).
  it.todo("loading the starting accounts includes the demo staff account, which can log in with role staff");
  it.todo("loading the starting accounts keeps failed-login counts, so a locked-out address stays locked out after a reset");
});
