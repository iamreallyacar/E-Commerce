import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, inTransaction } from "@/environment";
import {
  acceptPaymentNotice,
  advanceOrderStatus,
  cancelAndRefundOrder,
  listWebhookEvents,
  ordersForCustomer,
  retryWebhookEvent,
  salesOverview,
} from "@/orders";
import { holdUnits, ledgerForVariant } from "@/stock";
import { INTEGRATION_TEST_WEBHOOK_SECRET } from "../support/integration-settings";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

function signStripeEvent(eventObject: Record<string, unknown>): { body: string; signature: string } {
  const body = JSON.stringify(eventObject);
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload: body,
    secret: INTEGRATION_TEST_WEBHOOK_SECRET,
  });
  return { body, signature };
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function createPendingOrderWithHold(options: {
  orderNumber: string;
  customerId?: string;
  quantity?: number;
}): Promise<string> {
  const orderId = randomUUID();
  const customerId = options.customerId ?? DEMO_CUSTOMER.id;
  const quantity = options.quantity ?? 2;
  const total = TITANIUM_MUG.priceYen * quantity;

  await inTransaction(
    async (tx) => {
      await tx.order.create({
        data: {
          id: orderId,
          number: options.orderNumber,
          customerId,
          customerName: DEMO_CUSTOMER.name,
          shipPostcode: "401-0301",
          shipPrefecture: "Yamanashi",
          shipCity: "Fujikawaguchiko",
          shipStreet: "Funatsu 1",
          shipBuilding: null,
          total,
          status: "pending",
          paymentPageReference: `cs_test_${options.orderNumber}`,
          startedAt: new Date("2026-06-01T10:00:00.000Z"),
          paidAt: null,
        },
      });
      await tx.orderLine.create({
        data: {
          orderId,
          position: 0,
          productId: TITANIUM_MUG.id,
          variantId: TITANIUM_MUG.id,
          name: TITANIUM_MUG.name,
          variantLabel: "Standard",
          sku: "HCS-MUG-450",
          quantity,
          price: TITANIUM_MUG.priceYen,
        },
      });
      const held = await holdUnits(tx, orderId, customerId, [{ variantId: TITANIUM_MUG.id, units: quantity }]);
      if (!held.ok) {
        throw new Error("Could not hold units for test order");
      }
    },
    { timeLimitMs: 5_000 },
  );

  return orderId;
}

describe("V2 Slice 2: Order Cancellations, Stripe Refunds & Webhook Event Inspector", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("persists paymentIntentId and verified webhook events idempotently, and refuses unverified webhooks without storing them", async () => {
    const db = database();
    await createPendingOrderWithHold({ orderNumber: "HCS-HOOK-01", quantity: 2 });

    const invalidOutcome = await acceptPaymentNotice("{}", "t=1,v1=invalid");
    expect(invalidOutcome).toEqual({ ok: false, refusal: "not-stripe" });
    expect(await listWebhookEvents()).toHaveLength(0);

    const { body, signature } = signStripeEvent({
      id: "evt_paid_01",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_HCS-HOOK-01",
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_test_01",
          client_reference_id: "HCS-HOOK-01",
          metadata: { order_number: "HCS-HOOK-01" },
        },
      },
    });

    expect(await acceptPaymentNotice(body, signature)).toEqual({ ok: true });
    expect(await acceptPaymentNotice(body, signature)).toEqual({ ok: true });

    const order = await db.order.findUniqueOrThrow({ where: { number: "HCS-HOOK-01" } });
    expect(order.status).toBe("paid");
    expect(order.paymentIntentId).toBe("pi_test_01");

    const stock = await db.stock.findUniqueOrThrow({ where: { variantId: TITANIUM_MUG.id } });
    expect(stock.units).toBe(TITANIUM_MUG.stock - 2);

    const events = await listWebhookEvents();
    expect(events).toHaveLength(1);
    expect(events[0]?.stripeEventId).toBe("evt_paid_01");
    expect(events[0]?.status).toBe("processed");
    expect(events[0]?.orderNumber).toBe("HCS-HOOK-01");
  });

  it("cancels and refunds a paid order, restocks with refund_restock ledger entry, shows in customer history, and excludes from staff overview", async () => {
    const db = database();
    const orderId = await createPendingOrderWithHold({ orderNumber: "HCS-REF-01", quantity: 3 });

    const { body, signature } = signStripeEvent({
      id: "evt_paid_ref_01",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_HCS-REF-01",
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_test_ref_01",
          client_reference_id: "HCS-REF-01",
        },
      },
    });
    await acceptPaymentNotice(body, signature);

    expect(await salesOverview()).toEqual({
      totalRevenue: TITANIUM_MUG.priceYen * 3,
      orderCount: 1,
    });

    const otherCustomerOutcome = await cancelAndRefundOrder({
      orderNumber: "HCS-REF-01",
      actor: { role: "customer", customerId: "someone-else" },
      refundExecutor: () => Promise.resolve({ ok: true, refundId: "re_should_not_run", status: "succeeded" }),
    });
    expect(otherCustomerOutcome).toEqual({ ok: false, refusal: "order-not-found" });

    let capturedIdempotencyKey = "";
    const refundOutcome = await cancelAndRefundOrder({
      orderNumber: "HCS-REF-01",
      actor: { role: "customer", customerId: DEMO_CUSTOMER.id },
      refundExecutor: (req) => {
        capturedIdempotencyKey = req.idempotencyKey;
        return Promise.resolve({ ok: true, refundId: "re_test_01", status: "succeeded" });
      },
    });
    expect(refundOutcome).toEqual({ ok: true, status: "refunded", refundId: "re_test_01" });
    expect(capturedIdempotencyKey).toBe(`refund-${orderId}`);

    const refundedOrder = await db.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(refundedOrder.status).toBe("refunded");
    expect(refundedOrder.refundId).toBe("re_test_01");
    expect(refundedOrder.refundedAt).not.toBeNull();

    const stock = await db.stock.findUniqueOrThrow({ where: { variantId: TITANIUM_MUG.id } });
    expect(stock.units).toBe(TITANIUM_MUG.stock);

    const ledger = await ledgerForVariant(TITANIUM_MUG.id);
    const restockEntries = ledger.filter((entry) => entry.kind === "refund_restock" && entry.orderId === orderId);
    expect(restockEntries).toHaveLength(1);
    expect(restockEntries[0]?.change).toBe(3);
    expect(restockEntries[0]?.balanceAfter).toBe(TITANIUM_MUG.stock);

    const customerOrders = await ordersForCustomer(DEMO_CUSTOMER.id);
    expect(customerOrders.map((o) => ({ number: o.number, status: o.status }))).toEqual([
      { number: "HCS-REF-01", status: "refunded" },
    ]);

    expect(await salesOverview()).toEqual({ totalRevenue: 0, orderCount: 0 });
  });

  it("supports pending refunds finalized by webhook, reverts on Stripe failure, and blocks cancelling shipped orders", async () => {
    const db = database();
    await createPendingOrderWithHold({ orderNumber: "HCS-ASYNC-01", quantity: 1 });

    const paidNotice = signStripeEvent({
      id: "evt_paid_async_01",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_HCS-ASYNC-01",
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_test_async_01",
          client_reference_id: "HCS-ASYNC-01",
        },
      },
    });
    await acceptPaymentNotice(paidNotice.body, paidNotice.signature);

    const failedRefund = await cancelAndRefundOrder({
      orderNumber: "HCS-ASYNC-01",
      actor: { role: "staff" },
      refundExecutor: () => Promise.resolve({ ok: false, refusal: "stripe-unavailable", detail: "network timeout" }),
    });
    expect(failedRefund.ok).toBe(false);
    expect((await db.order.findUniqueOrThrow({ where: { number: "HCS-ASYNC-01" } })).status).toBe("paid");

    const pendingRefund = await cancelAndRefundOrder({
      orderNumber: "HCS-ASYNC-01",
      actor: { role: "staff" },
      refundExecutor: () => Promise.resolve({ ok: true, refundId: "re_pending_01", status: "pending" }),
    });
    expect(pendingRefund).toEqual({ ok: true, status: "refund_pending", refundId: "re_pending_01" });

    const customerOrdersWhilePending = await ordersForCustomer(DEMO_CUSTOMER.id);
    expect(customerOrdersWhilePending[0]?.status).toBe("refund_pending");

    const shipWhileRefunding = await advanceOrderStatus("HCS-ASYNC-01", "shipped");
    expect(shipWhileRefunding).toEqual({ ok: false, refusal: "invalid-transition" });

    const failedRefundWebhook = signStripeEvent({
      id: "evt_refund_failed_01",
      object: "event",
      type: "refund.updated",
      data: {
        object: {
          id: "re_pending_01",
          object: "refund",
          status: "failed",
          payment_intent: "pi_test_async_01",
          metadata: { order_number: "HCS-ASYNC-01" },
        },
      },
    });
    await acceptPaymentNotice(failedRefundWebhook.body, failedRefundWebhook.signature);
    expect((await db.order.findUniqueOrThrow({ where: { number: "HCS-ASYNC-01" } })).status).toBe("paid");
    expect((await db.stock.findUniqueOrThrow({ where: { variantId: TITANIUM_MUG.id } })).units).toBe(
      TITANIUM_MUG.stock - 1,
    );

    const retryPendingRefund = await cancelAndRefundOrder({
      orderNumber: "HCS-ASYNC-01",
      actor: { role: "staff" },
      refundExecutor: () => Promise.resolve({ ok: true, refundId: "re_pending_02", status: "pending" }),
    });
    expect(retryPendingRefund).toEqual({ ok: true, status: "refund_pending", refundId: "re_pending_02" });

    const refundWebhook = signStripeEvent({
      id: "evt_refund_done_01",
      object: "event",
      type: "refund.updated",
      data: {
        object: {
          id: "re_pending_02",
          object: "refund",
          status: "succeeded",
          payment_intent: "pi_test_async_01",
          metadata: { order_number: "HCS-ASYNC-01" },
        },
      },
    });
    await acceptPaymentNotice(refundWebhook.body, refundWebhook.signature);

    expect((await db.order.findUniqueOrThrow({ where: { number: "HCS-ASYNC-01" } })).status).toBe("refunded");
    expect((await db.stock.findUniqueOrThrow({ where: { variantId: TITANIUM_MUG.id } })).units).toBe(
      TITANIUM_MUG.stock,
    );
  });

  it("retries internally failed webhook events safely via retryWebhookEvent", async () => {
    const db = database();
    await createPendingOrderWithHold({ orderNumber: "HCS-RETRY-01", quantity: 1 });

    const payload = JSON.stringify({
      id: "evt_retry_01",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_HCS-RETRY-01",
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_test_retry_01",
          client_reference_id: "HCS-RETRY-01",
        },
      },
    });

    const recordId = randomUUID();
    await db.stripeWebhookEvent.create({
      data: {
        id: recordId,
        stripeEventId: "evt_retry_01",
        eventType: "checkout.session.completed",
        orderNumber: "HCS-RETRY-01",
        summary: "Checkout completed for HCS-RETRY-01 (cs_test_HCS-RETRY-01)",
        payload,
        status: "failed",
        error: "Simulated transient DB failure",
        receivedAt: new Date("2026-06-01T10:05:00.000Z"),
        processedAt: new Date("2026-06-01T10:05:01.000Z"),
      },
    });

    const retried = await retryWebhookEvent(recordId);
    expect(retried).toEqual({ ok: true, status: "processed" });

    const secondRetry = await retryWebhookEvent(recordId);
    expect(secondRetry).toEqual({ ok: false, refusal: "not-failed" });

    const order = await db.order.findUniqueOrThrow({ where: { number: "HCS-RETRY-01" } });
    expect(order.status).toBe("paid");
    expect(order.paymentIntentId).toBe("pi_test_retry_01");
  });

  it("deterministic-seed chaos: concurrent ship vs cancel races preserve stock, ledger, and status invariants", async () => {
    const db = database();
    const rng = mulberry32(20261221);
    const trials = 8;

    for (let i = 0; i < trials; i += 1) {
      const orderNumber = `HCS-RACE-${String(i).padStart(2, "0")}`;
      const orderId = await createPendingOrderWithHold({ orderNumber, quantity: 1 });
      const paidNotice = signStripeEvent({
        id: `evt_race_paid_${String(i)}`,
        object: "event",
        type: "checkout.session.completed",
        data: {
          object: {
            id: `cs_test_${orderNumber}`,
            object: "checkout.session",
            payment_status: "paid",
            payment_intent: `pi_race_${String(i)}`,
            client_reference_id: orderNumber,
          },
        },
      });
      await acceptPaymentNotice(paidNotice.body, paidNotice.signature);

      let refundCalls = 0;
      const tasks: Promise<unknown>[] = [
        advanceOrderStatus(orderNumber, "shipped"),
        cancelAndRefundOrder({
          orderNumber,
          actor: rng() < 0.5 ? { role: "staff" } : { role: "customer", customerId: DEMO_CUSTOMER.id },
          refundExecutor: () => {
            refundCalls += 1;
            return Promise.resolve({ ok: true, refundId: `re_race_${String(i)}`, status: "succeeded" });
          },
        }),
        cancelAndRefundOrder({
          orderNumber,
          actor: { role: "staff" },
          refundExecutor: () => {
            refundCalls += 1;
            return Promise.resolve({ ok: true, refundId: `re_race_${String(i)}`, status: "succeeded" });
          },
        }),
      ];

      await Promise.all(tasks);

      const finalOrder = await db.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(["shipped", "refunded"]).toContain(finalOrder.status);

      const ledger = await ledgerForVariant(TITANIUM_MUG.id);
      const restocksForOrder = ledger.filter((e) => e.kind === "refund_restock" && e.orderId === orderId);
      if (finalOrder.status === "refunded") {
        expect(refundCalls).toBe(1);
        expect(restocksForOrder).toHaveLength(1);
      } else {
        expect(refundCalls).toBe(0);
        expect(restocksForOrder).toHaveLength(0);
      }
    }

    const allOrders = await db.order.findMany();
    const shippedCount = allOrders.filter((o) => o.status === "shipped").length;
    const refundedCount = allOrders.filter((o) => o.status === "refunded").length;
    expect(shippedCount + refundedCount).toBe(trials);

    const stock = await db.stock.findUniqueOrThrow({ where: { variantId: TITANIUM_MUG.id } });
    expect(stock.units).toBe(TITANIUM_MUG.stock - shippedCount);

    const overview = await salesOverview();
    expect(overview.orderCount).toBe(shippedCount);
    expect(overview.totalRevenue).toBe(shippedCount * TITANIUM_MUG.priceYen);
  });

  it("flags late payment confirmation on a cancelled order as failed and marks unknown-order refund webhooks as ignored", async () => {
    const db = database();
    const orderId = await createPendingOrderWithHold({ orderNumber: "HCS-LATE-01", quantity: 1 });
    await db.order.update({ where: { id: orderId }, data: { status: "cancelled" } });

    const latePaid = signStripeEvent({
      id: "evt_late_paid_01",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_HCS-LATE-01",
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_test_late_01",
          client_reference_id: "HCS-LATE-01",
        },
      },
    });
    expect(await acceptPaymentNotice(latePaid.body, latePaid.signature)).toEqual({ ok: true });

    const unknownRefund = signStripeEvent({
      id: "evt_unknown_refund_01",
      object: "event",
      type: "refund.updated",
      data: {
        object: {
          id: "re_unknown_01",
          object: "refund",
          status: "succeeded",
          payment_intent: "pi_does_not_exist",
          metadata: { order_number: "HCS-DOES-NOT-EXIST" },
        },
      },
    });
    expect(await acceptPaymentNotice(unknownRefund.body, unknownRefund.signature)).toEqual({ ok: true });

    const events = await listWebhookEvents();
    const lateEvent = events.find((e) => e.stripeEventId === "evt_late_paid_01");
    expect(lateEvent?.status).toBe("failed");
    expect(lateEvent?.error).toContain("cancelled");

    const unknownEvent = events.find((e) => e.stripeEventId === "evt_unknown_refund_01");
    expect(unknownEvent?.status).toBe("ignored");
  });

  it("refuses cancelling shipped orders and fails refund webhook on shipped orders", async () => {
    const orderId = await createPendingOrderWithHold({ orderNumber: "HCS-SHIP-01", quantity: 1 });
    const paidNotice = signStripeEvent({
      id: "evt_ship_paid_01",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_HCS-SHIP-01",
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_ship_01",
          client_reference_id: "HCS-SHIP-01",
        },
      },
    });
    await acceptPaymentNotice(paidNotice.body, paidNotice.signature);
    expect(await advanceOrderStatus("HCS-SHIP-01", "shipped")).toEqual({ ok: true, status: "shipped" });

    let executorCalls = 0;
    const cancelShipped = await cancelAndRefundOrder({
      orderNumber: "HCS-SHIP-01",
      actor: { role: "staff" },
      refundExecutor: () => {
        executorCalls += 1;
        return Promise.resolve({ ok: true, refundId: "re_should_not_run", status: "succeeded" });
      },
    });
    expect(cancelShipped).toEqual({ ok: false, refusal: "not-cancellable" });
    expect(executorCalls).toBe(0);

    const lateRefundNotice = signStripeEvent({
      id: "evt_ship_refund_01",
      object: "event",
      type: "charge.refunded",
      data: {
        object: {
          id: "ch_ship_01",
          object: "charge",
          payment_intent: "pi_ship_01",
          refunded: true,
          metadata: {},
        },
      },
    });
    await acceptPaymentNotice(lateRefundNotice.body, lateRefundNotice.signature);
    const events = await listWebhookEvents();
    const lateEvent = events.find((e) => e.stripeEventId === "evt_ship_refund_01");
    expect(lateEvent?.status).toBe("failed");
    expect(orderId).toBeTruthy();
  });

  it("serializes concurrent retryWebhookEvent calls and recovers unprocessed webhook rows on redelivery", async () => {
    const db = database();
    await createPendingOrderWithHold({ orderNumber: "HCS-CONC-RETRY", quantity: 1 });
    const rawEvent = {
      id: "evt_conc_retry_01",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_HCS-CONC-RETRY",
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_conc_retry_01",
          client_reference_id: "HCS-CONC-RETRY",
        },
      },
    };
    const recordId = "wh-conc-retry-01";
    await db.stripeWebhookEvent.create({
      data: {
        id: recordId,
        stripeEventId: rawEvent.id,
        eventType: rawEvent.type,
        orderNumber: "HCS-CONC-RETRY",
        summary: "Simulated crash before processing",
        payload: JSON.stringify(rawEvent),
        status: "ignored",
        error: null,
        receivedAt: new Date("2026-06-01T12:00:00.000Z"),
        processedAt: null,
      },
    });

    const [first, second] = await Promise.all([retryWebhookEvent(recordId), retryWebhookEvent(recordId)]);
    const outcomes = [first, second];
    expect(outcomes.some((o) => o.ok && o.status === "processed")).toBe(true);
    expect(outcomes.some((o) => !o.ok && o.refusal === "not-failed")).toBe(true);

    const stored = await db.stripeWebhookEvent.findUniqueOrThrow({ where: { id: recordId } });
    expect(stored.status).toBe("processed");
  });

  it("recovers an order stuck in refund_pending with null refundId after a crash", async () => {
    const db = database();
    const orderId = await createPendingOrderWithHold({ orderNumber: "HCS-CRASH-REF", quantity: 1 });
    await db.order.update({
      where: { id: orderId },
      data: {
        status: "refund_pending",
        paymentIntentId: "pi_crash_ref_01",
        refundId: null,
      },
    });

    const recovered = await cancelAndRefundOrder({
      orderNumber: "HCS-CRASH-REF",
      actor: { role: "staff" },
      refundExecutor: () => Promise.resolve({ ok: true, refundId: "re_crash_recovered_01", status: "succeeded" }),
    });
    expect(recovered).toEqual({ ok: true, status: "refunded", refundId: "re_crash_recovered_01" });

    const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("refunded");
    expect(order.refundId).toBe("re_crash_recovered_01");
  });
});
