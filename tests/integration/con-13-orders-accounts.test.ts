import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { customerContact } from "@/accounts";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { DEMO_CUSTOMER } from "../support/starting-data";

describe("CON-13 Orders → Accounts", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("asking for the demo customer returns their name and email", async () => {
    const outcome = await customerContact(database(), DEMO_CUSTOMER.id);
    expect(outcome).toEqual({
      ok: true,
      name: DEMO_CUSTOMER.name,
      email: DEMO_CUSTOMER.email,
    });
  });

  it("asking for an account id that doesn't exist is refused as account not found", async () => {
    const outcome = await customerContact(database(), "acct-does-not-exist");
    expect(outcome).toEqual({ ok: false, refusal: "account-not-found" });
  });
});
