import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  accountForToken,
  completePasswordReset,
  logIn,
  registerCustomer,
  requestPasswordReset,
} from "@/accounts";
import { resetToStartingData } from "@/demo";
import {
  drainOutbox,
  enqueueEmailInTransaction,
  listDemoInboxMessages,
  listOutboxEmails,
  listOutboxEmailsForOrder,
  retryOutboxEmail,
  type EmailTransport,
} from "@/email";
import { database, disconnectDatabase, inTransaction, resetTestClock, setTestClock } from "@/environment";
import { acceptPaymentNotice, cancelAndRefundOrder } from "@/orders";
import { holdUnits } from "@/stock";
import { INTEGRATION_TEST_WEBHOOK_SECRET } from "../support/integration-settings";
import { DEMO_CUSTOMER, DEMO_STAFF, TITANIUM_MUG } from "../support/starting-data";

const TX_OPTIONS = { timeLimitMs: 5_000 };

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

async function createPendingOrderWithHold(orderNumber: string): Promise<string> {
  const orderId = randomUUID();
  const quantity = 1;
  const total = TITANIUM_MUG.priceYen * quantity;
  const startedAt = new Date("2026-06-01T10:00:00.000Z");

  await inTransaction(async (tx) => {
    await tx.order.create({
      data: {
        id: orderId,
        number: orderNumber,
        customerId: DEMO_CUSTOMER.id,
        customerName: DEMO_CUSTOMER.name,
        shipPostcode: "401-0301",
        shipPrefecture: "Yamanashi",
        shipCity: "Fujikawaguchiko",
        shipStreet: "Funatsu 1",
        shipBuilding: null,
        total,
        status: "pending",
        paymentPageReference: `cs_test_${orderNumber}`,
        startedAt,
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
    await holdUnits(tx, orderId, DEMO_CUSTOMER.id, [{ variantId: TITANIUM_MUG.id, units: quantity }]);
  }, TX_OPTIONS);

  return orderId;
}

describe("transactional outbox, demo inbox, and password reset", () => {
  beforeEach(async () => {
    resetTestClock();
    await resetToStartingData();
  });

  afterEach(() => {
    resetTestClock();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("enqueues and delivers order confirmation and refund emails and clears inbox on demo reset", async () => {
    const orderNumber = "HCS-EMAIL-1001";
    await createPendingOrderWithHold(orderNumber);

    const paidEvent = signStripeEvent({
      id: "evt_email_paid_1",
      type: "checkout.session.completed",
      data: {
        object: {
          id: `cs_test_${orderNumber}`,
          payment_status: "paid",
          payment_intent: "pi_email_1001",
          metadata: { order_number: orderNumber },
        },
      },
    });

    const noticeResult = await acceptPaymentNotice(paidEvent.body, paidEvent.signature);
    expect(noticeResult).toEqual({ ok: true });

    const orderEmailsAfterPay = await listOutboxEmailsForOrder(orderNumber);
    expect(orderEmailsAfterPay).toHaveLength(1);
    expect(orderEmailsAfterPay[0]?.kind).toBe("order_confirmation");
    expect(orderEmailsAfterPay[0]?.status).toBe("sent");
    expect(orderEmailsAfterPay[0]?.recipientEmail).toBe(DEMO_CUSTOMER.email);

    const refundOutcome = await cancelAndRefundOrder({
      orderNumber,
      actor: { role: "staff" },
      refundExecutor: () =>
        Promise.resolve({
          ok: true as const,
          refundId: "re_email_1001",
          status: "succeeded" as const,
        }),
    });
    expect(refundOutcome.ok).toBe(true);

    const orderEmailsAfterRefund = await listOutboxEmailsForOrder(orderNumber);
    expect(orderEmailsAfterRefund).toHaveLength(2);
    expect(orderEmailsAfterRefund.map((e) => e.kind).sort()).toEqual([
      "order_confirmation",
      "order_refund",
    ]);
    expect(orderEmailsAfterRefund.every((e) => e.status === "sent")).toBe(true);

    const inboxForCustomer = await listDemoInboxMessages({ recipientEmail: DEMO_CUSTOMER.email });
    expect(inboxForCustomer).toHaveLength(2);
    expect(inboxForCustomer[0]?.links[0]?.href).toBe(`/orders/${orderNumber}`);

    const inboxForOther = await listDemoInboxMessages({ recipientEmail: "nobody@example.com" });
    expect(inboxForOther).toHaveLength(0);

    await resetToStartingData();
    expect(await listDemoInboxMessages()).toHaveLength(0);
    expect(await listOutboxEmails()).toHaveLength(0);
  });

  it("tracks retries, marks exhausted emails failed, and allows staff retry", async () => {
    let currentTime = new Date("2026-06-01T12:00:00.000Z");
    setTestClock(currentTime);

    const emailId = await inTransaction(async (tx) => {
      return enqueueEmailInTransaction(tx, {
        kind: "order_confirmation",
        recipientEmail: "retry@example.com",
        subject: "Order retry test",
        bodyText: "Body",
        orderNumber: "HCS-RETRY-1",
        maxAttempts: 2,
      });
    }, TX_OPTIONS);

    const failingTransport: EmailTransport = {
      send() {
        return Promise.reject(new Error("SMTP mock failure"));
      },
    };

    const first = await drainOutbox({ transport: failingTransport });
    expect(first).toEqual({ claimed: 1, sent: 0, retried: 1, failed: 0 });

    let rows = await listOutboxEmailsForOrder("HCS-RETRY-1");
    expect(rows[0]?.status).toBe("pending");
    expect(rows[0]?.attempts).toBe(1);
    expect(rows[0]?.lastError).toBe("SMTP mock failure");

    currentTime = new Date(currentTime.getTime() + 60_000);
    setTestClock(currentTime);
    const second = await drainOutbox({ transport: failingTransport });
    expect(second).toEqual({ claimed: 1, sent: 0, retried: 0, failed: 1 });

    rows = await listOutboxEmailsForOrder("HCS-RETRY-1");
    expect(rows[0]?.status).toBe("failed");
    expect(rows[0]?.attempts).toBe(2);

    const retryOutcome = await retryOutboxEmail(emailId);
    expect(retryOutcome).toEqual({ ok: true, status: "sent" });

    const inbox = await listDemoInboxMessages({ recipientEmail: "retry@example.com" });
    expect(inbox).toHaveLength(1);
  });

  it("supports customer password reset with SHA-256 hash storage, 30m expiry, single-use, session invalidation, and blocks staff/demo accounts", async () => {
    let currentTime = new Date("2026-06-01T14:00:00.000Z");
    setTestClock(currentTime);

    const reg = await registerCustomer("Yuki Tanaka", "yuki@example.com", "old-password-1");
    expect(reg.ok).toBe(true);
    if (!reg.ok) {
      return;
    }
    const firstSessionToken = reg.token;
    expect(await accountForToken(firstSessionToken)).not.toBeNull();

    expect(await requestPasswordReset("nonexistent@example.com")).toEqual({ ok: true });
    expect(await requestPasswordReset(DEMO_STAFF.email)).toEqual({ ok: true });
    expect(await requestPasswordReset(DEMO_CUSTOMER.email)).toEqual({ ok: true });
    expect(await listDemoInboxMessages()).toHaveLength(0);

    expect(await requestPasswordReset("YUKI@EXAMPLE.COM")).toEqual({ ok: true });
    expect(await requestPasswordReset("YUKI@EXAMPLE.COM")).toEqual({ ok: true });
    const inbox = await listDemoInboxMessages({ recipientEmail: "yuki@example.com" });
    expect(inbox).toHaveLength(1);

    const resetHref = inbox[0]?.links[0]?.href ?? "";
    expect(resetHref.startsWith("/reset-password/")).toBe(true);
    const rawToken = resetHref.replace("/reset-password/", "");

    const storedTokens = await database().passwordResetToken.findMany({
      where: { accountId: reg.account.id },
    });
    expect(storedTokens).toHaveLength(1);
    expect(storedTokens[0]?.tokenHash).not.toBe(rawToken);
    expect(storedTokens[0]?.tokenHash).toMatch(/^[0-9a-f]{64}$/);

    const shortOutcome = await completePasswordReset(rawToken, "short");
    expect(shortOutcome).toEqual({ ok: false, refusal: "password-too-short" });

    currentTime = new Date(currentTime.getTime() + 31 * 60 * 1000);
    setTestClock(currentTime);
    const expiredOutcome = await completePasswordReset(rawToken, "new-password-2");
    expect(expiredOutcome).toEqual({ ok: false, refusal: "token-invalid-or-expired" });

    expect(await requestPasswordReset("yuki@example.com")).toEqual({ ok: true });
    const inbox2 = await listDemoInboxMessages({ recipientEmail: "yuki@example.com" });
    const freshToken = (inbox2[0]?.links[0]?.href ?? "").replace("/reset-password/", "");

    const okOutcome = await completePasswordReset(freshToken, "new-password-2");
    expect(okOutcome).toEqual({ ok: true });

    const replayOutcome = await completePasswordReset(freshToken, "another-password-3");
    expect(replayOutcome).toEqual({ ok: false, refusal: "token-invalid-or-expired" });

    expect(await accountForToken(firstSessionToken)).toBeNull();

    const oldLogin = await logIn("yuki@example.com", "old-password-1");
    expect(oldLogin.ok).toBe(false);

    const newLogin = await logIn("yuki@example.com", "new-password-2");
    expect(newLogin.ok).toBe(true);
  });

  it("preserves outbox delivery and single-use reset invariants under deterministic chaos concurrency", async () => {
    const rng = mulberry32(20261221);
    let currentTime = new Date("2026-06-01T16:00:00.000Z");
    setTestClock(currentTime);

    const emailCount = 12;
    await inTransaction(async (tx) => {
      for (let i = 0; i < emailCount; i += 1) {
        await enqueueEmailInTransaction(tx, {
          kind: "order_confirmation",
          recipientEmail: `chaos-${String(i)}@example.com`,
          subject: `Chaos email ${String(i)}`,
          bodyText: `Message ${String(i)}`,
          orderNumber: `HCS-CHAOS-${String(i)}`,
          maxAttempts: 3,
        });
      }
    }, TX_OPTIONS);

    const deliveredIds = new Map<string, number>();
    const flakyTransport: EmailTransport = {
      send(email) {
        if (rng() < 0.35) {
          return Promise.reject(new Error("Transient chaos error"));
        }
        deliveredIds.set(email.id, (deliveredIds.get(email.id) ?? 0) + 1);
        return Promise.resolve();
      },
    };

    for (let round = 0; round < 6; round += 1) {
      await Promise.all([
        drainOutbox({ transport: flakyTransport, limit: 6 }),
        drainOutbox({ transport: flakyTransport, limit: 6 }),
        drainOutbox({ transport: flakyTransport, limit: 6 }),
      ]);
      currentTime = new Date(currentTime.getTime() + 5 * 60 * 1000);
      setTestClock(currentTime);
    }

    const allOutbox = await listOutboxEmails({ limit: 50 });
    expect(allOutbox).toHaveLength(emailCount);
    for (const row of allOutbox) {
      expect(["sent", "failed"]).toContain(row.status);
      expect(row.attempts).toBeLessThanOrEqual(row.maxAttempts);
      if (row.status === "sent") {
        expect(deliveredIds.get(row.id)).toBe(1);
      } else {
        expect(deliveredIds.get(row.id) ?? 0).toBe(0);
      }
    }

    const reg = await registerCustomer("Chaos User", "chaos-reset@example.com", "initial-pass-1");
    expect(reg.ok).toBe(true);
    await requestPasswordReset("chaos-reset@example.com");
    const inbox = await listDemoInboxMessages({ recipientEmail: "chaos-reset@example.com" });
    const rawToken = (inbox[0]?.links[0]?.href ?? "").replace("/reset-password/", "");

    const raceResults = await Promise.all(
      Array.from({ length: 6 }, (_, idx) =>
        completePasswordReset(rawToken, `raced-password-${String(idx)}`),
      ),
    );
    const successes = raceResults.filter((r) => r.ok);
    const failures = raceResults.filter((r) => !r.ok);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(5);
  });

  it("marks a pending outbox email that already reached maxAttempts as failed without sending again", async () => {
    const baseTime = new Date("2026-06-01T16:00:00.000Z");
    setTestClock(baseTime);

    const emailId = await inTransaction(async (tx) => {
      return enqueueEmailInTransaction(tx, {
        kind: "order_confirmation",
        recipientEmail: "crashed-lease@example.com",
        subject: "Crash lease test",
        bodyText: "Body",
        orderNumber: "HCS-LEASE-1",
        maxAttempts: 2,
      });
    }, TX_OPTIONS);

    await database().outboxEmail.update({
      where: { id: emailId },
      data: { attempts: 2, nextAttemptAt: new Date(baseTime.getTime() - 1000) },
    });

    let sendCalls = 0;
    const spyTransport: EmailTransport = {
      send() {
        sendCalls += 1;
        return Promise.resolve();
      },
    };

    const drained = await drainOutbox({ transport: spyTransport });
    expect(drained).toEqual({ claimed: 0, sent: 0, retried: 0, failed: 0 });
    expect(sendCalls).toBe(0);

    const rows = await listOutboxEmailsForOrder("HCS-LEASE-1");
    expect(rows[0]?.status).toBe("failed");
    expect(rows[0]?.attempts).toBe(2);
  });
});
