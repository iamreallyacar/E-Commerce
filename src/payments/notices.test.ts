import Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { verifyNotice } from "./notices";

const TEST_WEBHOOK_SECRET = "whsec_unit_test_secret";

describe("notices", () => {
  it("A body signed with the webhook secret for a paid checkout.session.completed is order-paid with its order number and session id", () => {
    const payload = JSON.stringify({
      id: "evt_1",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_123",
          object: "checkout.session",
          payment_status: "paid",
          client_reference_id: "HCS-2A3B4C",
          metadata: { order_number: "HCS-2A3B4C" },
        },
      },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: TEST_WEBHOOK_SECRET });

    expect(verifyNotice(payload, signature, TEST_WEBHOOK_SECRET)).toEqual({
      ok: true,
      notice: { kind: "order-paid", orderNumber: "HCS-2A3B4C", reference: "cs_test_123" },
    });
  });

  it("A completed session with payment_status unpaid, and another event type, are other", () => {
    const unpaidPayload = JSON.stringify({
      id: "evt_2",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_unpaid",
          object: "checkout.session",
          payment_status: "unpaid",
          client_reference_id: "HCS-2A3B4C",
        },
      },
    });
    const unpaidSig = Stripe.webhooks.generateTestHeaderString({ payload: unpaidPayload, secret: TEST_WEBHOOK_SECRET });
    expect(verifyNotice(unpaidPayload, unpaidSig, TEST_WEBHOOK_SECRET)).toEqual({
      ok: true,
      notice: { kind: "other" },
    });

    const otherPayload = JSON.stringify({
      id: "evt_3",
      object: "event",
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_1", object: "payment_intent" } },
    });
    const otherSig = Stripe.webhooks.generateTestHeaderString({ payload: otherPayload, secret: TEST_WEBHOOK_SECRET });
    expect(verifyNotice(otherPayload, otherSig, TEST_WEBHOOK_SECRET)).toEqual({
      ok: true,
      notice: { kind: "other" },
    });
  });

  it("A wrong signature and a body changed after signing are refused as not-stripe", () => {
    const payload = JSON.stringify({
      id: "evt_4",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_456",
          object: "checkout.session",
          payment_status: "paid",
          client_reference_id: "HCS-2A3B4C",
        },
      },
    });
    const validSig = Stripe.webhooks.generateTestHeaderString({ payload, secret: TEST_WEBHOOK_SECRET });

    expect(verifyNotice(payload, "t=1,v1=invalid", TEST_WEBHOOK_SECRET)).toEqual({
      ok: false,
      refusal: "not-stripe",
    });
    expect(verifyNotice(payload.replace("HCS-2A3B4C", "HCS-9Z8Y7X"), validSig, TEST_WEBHOOK_SECRET)).toEqual({
      ok: false,
      refusal: "not-stripe",
    });
  });
});
