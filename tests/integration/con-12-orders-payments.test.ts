import { randomBytes } from "node:crypto";
import Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { openPaymentPage, readPaymentPageState, verifyNotice } from "@/payments";
import { INTEGRATION_TEST_PUBLIC_ADDRESS, INTEGRATION_TEST_WEBHOOK_SECRET } from "../support/integration-settings";
import { TITANIUM_MUG } from "../support/starting-data";

function uniqueOrderNumber(): string {
  return `HCS-${randomBytes(4).toString("hex").toUpperCase()}`;
}

describe("CON-12 Orders → Payments", () => {
  it("opening a payment page for an order number, its lines, its total, an end 30 minutes away and return addresses returns the page's reference and a checkout.stripe.com address", async () => {
    const orderNumber = uniqueOrderNumber();
    const endsAt = new Date(Date.now() + 30 * 60 * 1000);
    const outcome = await openPaymentPage({
      orderNumber,
      lines: [{ name: TITANIUM_MUG.name, quantity: 1, price: TITANIUM_MUG.priceYen }],
      total: TITANIUM_MUG.priceYen,
      endsAt,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/${orderNumber}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    expect(outcome.reference).toMatch(/^cs_test_/);
    expect(outcome.address).toMatch(/^https:\/\/checkout\.stripe\.com\//);
  });

  it("reading the state of a page just opened returns open", async () => {
    const orderNumber = uniqueOrderNumber();
    const endsAt = new Date(Date.now() + 30 * 60 * 1000);
    const opened = await openPaymentPage({
      orderNumber,
      lines: [{ name: TITANIUM_MUG.name, quantity: 1, price: TITANIUM_MUG.priceYen }],
      total: TITANIUM_MUG.priceYen,
      endsAt,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/${orderNumber}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });
    if (!opened.ok) {
      throw new Error(opened.detail);
    }

    const state = await readPaymentPageState(opened.reference);
    expect(state).toEqual({ ok: true, state: "open" });
  });

  it("verifying a notice body signed with the webhook signing secret returns which order was paid", () => {
    const payload = JSON.stringify({
      id: "evt_con12_1",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_con12",
          object: "checkout.session",
          payment_status: "paid",
          client_reference_id: "HCS-4C5D6E",
        },
      },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: INTEGRATION_TEST_WEBHOOK_SECRET,
    });

    expect(verifyNotice(payload, signature)).toEqual({
      ok: true,
      notice: { kind: "order-paid", orderNumber: "HCS-4C5D6E", reference: "cs_test_con12" },
    });
  });

  it("verifying a notice body with a wrong signature is refused as the notice isn't Stripe's", () => {
    expect(verifyNotice("{}", "t=1,v1=wrong")).toEqual({
      ok: false,
      refusal: "not-stripe",
    });
  });
});
