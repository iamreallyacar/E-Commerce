import Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { settings } from "@/environment";
import { openPaymentPage, readPaymentPageState } from "@/payments";
import { INTEGRATION_TEST_PUBLIC_ADDRESS } from "../support/integration-settings";
import { TITANIUM_MUG } from "../support/starting-data";

describe("CON-14 Payments → Stripe (real sandbox)", () => {
  it("creating a Checkout Session in yen with one line, the order number, an expiry 30 minutes and 30 seconds away and return addresses returns its id and payment page address, in test mode", async () => {
    const beforeSeconds = Math.floor(Date.now() / 1000);
    const endsAt = new Date(Date.now() + 30 * 60 * 1000);
    const outcome = await openPaymentPage({
      orderNumber: "HCS-5D6E7F",
      lines: [{ name: TITANIUM_MUG.name, quantity: 1, price: TITANIUM_MUG.priceYen }],
      total: TITANIUM_MUG.priceYen,
      endsAt,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/HCS-5D6E7F?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }

    const stripe = new Stripe(settings().stripeSecretKey);
    const session = await stripe.checkout.sessions.retrieve(outcome.reference);
    expect(session.livemode).toBe(false);
    expect(session.currency).toBe("jpy");
    expect(session.amount_total).toBe(TITANIUM_MUG.priceYen);
    expect(session.client_reference_id).toBe("HCS-5D6E7F");
    expect(session.metadata?.order_number).toBe("HCS-5D6E7F");
    expect(session.expires_at).toBeGreaterThanOrEqual(beforeSeconds + 30 * 60 + 29);
    expect(session.expires_at).toBeLessThanOrEqual(beforeSeconds + 30 * 60 + 35);
    expect(outcome.address).toMatch(/^https:\/\/checkout\.stripe\.com\//);
  });

  it("reading that session returns state open, with the order number attached", async () => {
    const endsAt = new Date(Date.now() + 30 * 60 * 1000);
    const opened = await openPaymentPage({
      orderNumber: "HCS-6E7F8G",
      lines: [{ name: TITANIUM_MUG.name, quantity: 1, price: TITANIUM_MUG.priceYen }],
      total: TITANIUM_MUG.priceYen,
      endsAt,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/HCS-6E7F8G?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });
    if (!opened.ok) {
      throw new Error(opened.detail);
    }

    const state = await readPaymentPageState(opened.reference);
    expect(state).toEqual({ ok: true, state: "open" });

    const stripe = new Stripe(settings().stripeSecretKey);
    const session = await stripe.checkout.sessions.retrieve(opened.reference);
    expect(session.client_reference_id).toBe("HCS-6E7F8G");
  });

  it("a Stripe error, such as reading a session id that doesn't exist, comes back as CON-12's refusal that Stripe can't be reached or refused", async () => {
    const outcome = await readPaymentPageState("cs_test_does_not_exist_000");
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.refusal).toBe("stripe-unavailable");
      expect(outcome.detail.length).toBeGreaterThan(0);
    }
  });
});
