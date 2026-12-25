import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { logIn, registerCustomer, requestPasswordReset } from "@/accounts";
import { POST as stripeNoticesPost } from "@/app/api/stripe/notices/route";
import { addToCart, customerCart, mergeVisitorCart } from "@/cart";
import { browseProducts } from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { drainOutbox, enqueueEmailInTransaction, retryOutboxEmail } from "@/email";
import { database, disconnectDatabase, inTransaction, now } from "@/environment";
import {
  acceptPaymentNotice,
  advanceOrderStatus,
  cancelAndRefundOrder,
  expirePendingOrders,
  listWebhookEvents,
  PAYMENT_HOLD_MS,
  startPaying,
} from "@/orders";
import { INTEGRATION_TEST_PUBLIC_ADDRESS, INTEGRATION_TEST_WEBHOOK_SECRET } from "../support/integration-settings";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

const SHIPPING_ADDRESS = {
  postcode: "401-0301",
  prefecture: "Yamanashi",
  city: "Fujikawaguchiko",
  street: "Funatsu 1234",
  building: null,
};

function signPayload(payload: string): string {
  return Stripe.webhooks.generateTestHeaderString({
    payload,
    secret: INTEGRATION_TEST_WEBHOOK_SECRET,
  });
}

describe("Whole-version adversarial audit regressions", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("HTTP /api/stripe/notices rejects missing/invalid/malformed signed payloads with 400 and oversized chunked payloads with 413", async () => {
    const noSig = await stripeNoticesPost(
      new Request(`${INTEGRATION_TEST_PUBLIC_ADDRESS}/api/stripe/notices`, {
        method: "POST",
        body: "{}",
      }),
    );
    expect(noSig.status).toBe(400);

    for (const malformed of ["{}", JSON.stringify({ id: "evt_no_type" }), JSON.stringify({ type: "charge.updated" })]) {
      const res = await stripeNoticesPost(
        new Request(`${INTEGRATION_TEST_PUBLIC_ADDRESS}/api/stripe/notices`, {
          method: "POST",
          headers: { "stripe-signature": signPayload(malformed) },
          body: malformed,
        }),
      );
      expect(res.status).toBe(400);
    }

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const chunk = new Uint8Array(64 * 1024).fill(65);
        for (let i = 0; i < 6; i += 1) {
          controller.enqueue(chunk);
        }
        controller.close();
      },
    });
    const oversized = await stripeNoticesPost(
      new Request(`${INTEGRATION_TEST_PUBLIC_ADDRESS}/api/stripe/notices`, {
        method: "POST",
        headers: { "stripe-signature": "t=1,v1=abc" },
        body: stream,
        duplex: "half",
      } as RequestInit),
    );
    expect(oversized.status).toBe(413);
  });

  it("startPaying releases holds and keeps cart when payment service fails, cancels prior pending order, and refuses superseded orders", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);

    const failed = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
      paymentPageOpener: () => Promise.resolve({ ok: false, refusal: "stripe-unavailable", detail: "network down" }),
    });
    expect(failed).toEqual({ ok: false, refusal: "payment-not-possible" });
    const holdsAfterFail = await database().hold.count();
    expect(holdsAfterFail).toBe(0);
    const cartAfterFail = await customerCart(DEMO_CUSTOMER.id);
    expect(cartAfterFail.lines.length).toBe(1);

    const first = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
      paymentPageOpener: (req) =>
        Promise.resolve({
          ok: true,
          reference: `fake_${req.orderNumber}`,
          address: "https://checkout.stripe.com/c/pay/fake1",
        }),
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const second = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
      paymentPageOpener: (req) =>
        Promise.resolve({
          ok: true,
          reference: `fake_${req.orderNumber}`,
          address: "https://checkout.stripe.com/c/pay/fake2",
        }),
    });
    expect(second.ok).toBe(true);
    const firstRow = await database().order.findUnique({ where: { number: first.orderNumber } });
    expect(firstRow?.status).toBe("cancelled");

    const superseded = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
      paymentPageOpener: async (req) => {
        await database().order.update({
          where: { number: req.orderNumber },
          data: { status: "cancelled" },
        });
        return {
          ok: true,
          reference: `fake_superseded_${req.orderNumber}`,
          address: "https://checkout.stripe.com/c/pay/superseded",
        };
      },
    });
    expect(superseded).toEqual({ ok: false, refusal: "payment-not-possible" });
  });

  it("expirePendingOrders preserves minute-29 completed Stripe sessions and cancels expired ones", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const started = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
      paymentPageOpener: () =>
        Promise.resolve({
          ok: true,
          reference: "cs_test_min29_completed",
          address: "https://checkout.stripe.com/c/pay/min29",
        }),
    });
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    const after30m = new Date(now().getTime() + PAYMENT_HOLD_MS + 1_000);
    const skippedComplete = await expirePendingOrders(after30m, {
      readPageState: () => Promise.resolve({ ok: true, state: "complete" }),
    });
    expect(skippedComplete).toBe(0);
    const stillPending = await database().order.findUnique({ where: { number: started.orderNumber } });
    expect(stillPending?.status).toBe("pending");

    const cancelledExpired = await expirePendingOrders(after30m, {
      readPageState: () => Promise.resolve({ ok: true, state: "expired" }),
    });
    expect(cancelledExpired).toBe(1);
    const afterExpiry = await database().order.findUnique({ where: { number: started.orderNumber } });
    expect(afterExpiry?.status).toBe("cancelled");
  });

  it("refund.failed reverts order to paid and subsequent retry uses a new idempotency key; stripe-unavailable prevents ship race", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const started = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
      paymentPageOpener: (req) =>
        Promise.resolve({
          ok: true,
          reference: `fake_${req.orderNumber}`,
          address: "https://checkout.stripe.com/c/pay/ref1",
        }),
    });
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    const paidPayload = JSON.stringify({
      id: `evt_paid_${randomUUID()}`,
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: `fake_${started.orderNumber}`,
          payment_status: "paid",
          client_reference_id: started.orderNumber,
          payment_intent: "pi_refund_retry_test",
        },
      },
    });
    const paidRes = await stripeNoticesPost(
      new Request(`${INTEGRATION_TEST_PUBLIC_ADDRESS}/api/stripe/notices`, {
        method: "POST",
        headers: { "stripe-signature": signPayload(paidPayload) },
        body: paidPayload,
      }),
    );
    expect(paidRes.status).toBe(200);

    const seenKeys: string[] = [];
    const pendingRefund = await cancelAndRefundOrder({
      orderNumber: started.orderNumber,
      actor: { role: "staff" },
      refundExecutor: (req) => {
        seenKeys.push(req.idempotencyKey);
        return Promise.resolve({ ok: true, refundId: "re_fail_1", status: "pending" });
      },
    });
    expect(pendingRefund).toEqual({ ok: true, status: "refund_pending", refundId: "re_fail_1" });

    const failedRefundPayload = JSON.stringify({
      id: `evt_ref_failed_${randomUUID()}`,
      object: "event",
      type: "refund.failed",
      data: {
        object: {
          id: "re_fail_1",
          status: "failed",
          payment_intent: "pi_refund_retry_test",
          metadata: { order_number: started.orderNumber },
        },
      },
    });
    await acceptPaymentNotice(failedRefundPayload, signPayload(failedRefundPayload));
    const reverted = await database().order.findUnique({ where: { number: started.orderNumber } });
    expect(reverted?.status).toBe("paid");

    const secondPending = await cancelAndRefundOrder({
      orderNumber: started.orderNumber,
      actor: { role: "staff" },
      refundExecutor: (req) => {
        seenKeys.push(req.idempotencyKey);
        return Promise.resolve({ ok: true, refundId: "re_retry_2", status: "pending" });
      },
    });
    expect(secondPending).toEqual({ ok: true, status: "refund_pending", refundId: "re_retry_2" });
    expect(seenKeys.length).toBe(2);
    expect(seenKeys[1]).not.toBe(seenKeys[0]);

    const shipDuringPending = await advanceOrderStatus(started.orderNumber, "shipped");
    expect(shipDuringPending).toEqual({ ok: false, refusal: "invalid-transition" });
  });

  it("concurrent duplicate webhook deliveries keep status processed and never overwrite to ignored", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const started = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
      paymentPageOpener: (req) =>
        Promise.resolve({
          ok: true,
          reference: `fake_${req.orderNumber}`,
          address: "https://checkout.stripe.com/c/pay/dup1",
        }),
    });
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    const eventId = `evt_dup_${randomUUID()}`;
    const payload = JSON.stringify({
      id: eventId,
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: `fake_${started.orderNumber}`,
          payment_status: "paid",
          client_reference_id: started.orderNumber,
          payment_intent: "pi_dup_test",
        },
      },
    });
    const sig = signPayload(payload);
    await Promise.all([
      acceptPaymentNotice(payload, sig),
      acceptPaymentNotice(payload, sig),
      acceptPaymentNotice(payload, sig),
    ]);

    const events = await listWebhookEvents();
    const record = events.find((e) => e.stripeEventId === eventId);
    expect(record?.status).toBe("processed");
  });

  it("concurrent mergeVisitorCart, retryOutboxEmail, login lockout, and password reset preserve concurrency invariants", async () => {
    await Promise.all([
      mergeVisitorCart(DEMO_CUSTOMER.id, [{ variantId: TITANIUM_MUG.id, quantity: 2 }]),
      mergeVisitorCart(DEMO_CUSTOMER.id, [{ variantId: TITANIUM_MUG.id, quantity: 3 }]),
    ]);
    const merged = await customerCart(DEMO_CUSTOMER.id);
    expect(merged.lines[0]?.quantity).toBe(5);

    const emailId = await inTransaction(
      (tx) =>
        enqueueEmailInTransaction(tx, {
          kind: "order_confirmation",
          recipientEmail: DEMO_CUSTOMER.email,
          subject: "Retry race test",
          bodyText: "Body",
          links: [],
          orderNumber: null,
        }),
      { timeLimitMs: 5_000 },
    );
    await database().outboxEmail.update({
      where: { id: emailId },
      data: { status: "failed", attempts: 3, lastError: "boom" },
    });
    const [r1, r2] = await Promise.all([retryOutboxEmail(emailId), retryOutboxEmail(emailId)]);
    expect([r1.ok, r2.ok].filter(Boolean).length).toBe(1);
    const finalEmail = await database().outboxEmail.findUnique({ where: { id: emailId } });
    expect(finalEmail?.status).toBe("sent");

    const reg = await registerCustomer("Race User", "race-user@example.com", "correct-password-1");
    expect(reg.ok).toBe(true);
    const attempts = await Promise.all(
      Array.from({ length: 15 }, () => logIn("race-user@example.com", "wrong-password-x", "198.51.100.77")),
    );
    const lockedCount = attempts.filter((a) => !a.ok && a.refusal === "too-many-attempts").length;
    expect(lockedCount).toBeGreaterThanOrEqual(6);

    await Promise.all([
      requestPasswordReset("race-user@example.com", { autoDrain: false }),
      requestPasswordReset("race-user@example.com", { autoDrain: false }),
      requestPasswordReset("race-user@example.com", { autoDrain: false }),
    ]);
    const activeTokens = await database().passwordResetToken.count({
      where: { usedAt: null },
    });
    expect(activeTokens).toBe(1);
    await drainOutbox();
  });

  it("browseProducts with minPrice filters displayed and sorted minPrice for multi-variant products", async () => {
    const result = await browseProducts({ minPrice: 20_000, sort: "price-asc" }, null);
    expect(result.products.length).toBeGreaterThan(0);
    for (const product of result.products) {
      expect(product.minPrice).toBeGreaterThanOrEqual(20_000);
    }
    for (let i = 1; i < result.products.length; i += 1) {
      const prev = result.products[i - 1];
      const curr = result.products[i];
      if (prev !== undefined && curr !== undefined) {
        expect(curr.minPrice).toBeGreaterThanOrEqual(prev.minPrice);
      }
    }
  });
});
