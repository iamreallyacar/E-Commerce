import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { accountForToken, logIn, type AccountView } from "@/accounts";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { DEMO_CUSTOMER } from "../support/starting-data";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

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
    await resetToStartingData();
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

  // Added in slice 3, since the cases above leave SYS-2's and SYS-3's rules unchecked until milestone 2's system tests.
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
    // The movable clock comes in milestone 2 (WRITING INTEGRATION TESTS in TESTING.md).
    await database().login.updateMany({ where: { accountId: DEMO_CUSTOMER.id }, data: { endsAt: new Date(Date.now() - 1000) } });
    expect(await accountForToken(token)).toBeNull();
  });
});
