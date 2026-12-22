import crypto from "node:crypto";
import { emptyCart } from "@/cart";
import { drainOutbox, enqueueEmailInTransaction } from "@/email";
import { database, inTransaction, now } from "@/environment";
import { parseStoredStripeEvent, verifyStripeEvent, type VerifiedStripeEvent } from "@/payments";
import { releaseHeldUnits, sellHeldUnits } from "@/stock";
import { completeOrderRefundInTransaction, revertFailedRefundInTransaction } from "./refunds";

const NOTICE_TIME_LIMIT_MS = 5_000;

export type NoticeOutcome = { ok: true } | { ok: false; refusal: "not-stripe" };

export type WebhookEventStatus = "processed" | "ignored" | "failed";

export interface StoredWebhookEvent {
  id: string;
  stripeEventId: string;
  eventType: string;
  orderNumber: string | null;
  summary: string;
  status: WebhookEventStatus;
  error: string | null;
  receivedAt: Date;
  processedAt: Date | null;
}

export type RetryWebhookOutcome =
  | { ok: true; status: WebhookEventStatus }
  | { ok: false; refusal: "event-not-found" | "not-failed"; error?: string };

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function applyVerifiedStripeEvent(
  event: VerifiedStripeEvent,
): Promise<{ status: "processed" | "ignored"; orderNumber: string | null }> {
  const { detail } = event;
  if (detail.kind === "other") {
    return { status: "ignored", orderNumber: event.orderNumber };
  }

  const txResult = await inTransaction(
    async (transaction) => {
      if (detail.kind === "order-paid" || detail.kind === "order-expired") {
        const rows = await transaction.$queryRaw<
          { id: string; customer_id: string; customer_name: string; total: number; status: string }[]
        >`
          SELECT id, customer_id, customer_name, total, status
          FROM orders
          WHERE number = ${detail.orderNumber}
          FOR UPDATE
        `;
        const row = rows[0];
        if (row === undefined) {
          return { status: "ignored" as const, orderNumber: event.orderNumber, enqueuedEmail: false };
        }
        if (row.status !== "pending") {
          if (detail.kind === "order-paid" && row.status === "cancelled") {
            throw new Error(
              `Payment confirmation arrived for cancelled order ${detail.orderNumber}; manual reconciliation required.`,
            );
          }
          return { status: "ignored" as const, orderNumber: event.orderNumber, enqueuedEmail: false };
        }

        if (detail.kind === "order-expired") {
          await transaction.order.update({
            where: { id: row.id },
            data: { status: "cancelled" },
          });
          await releaseHeldUnits(transaction, row.id);
          return { status: "processed" as const, orderNumber: event.orderNumber, enqueuedEmail: false };
        }

        await transaction.order.update({
          where: { id: row.id },
          data: {
            status: "paid",
            paidAt: now(),
            paymentIntentId: detail.paymentIntentId,
          },
        });
        await sellHeldUnits(transaction, row.id);
        await emptyCart(transaction, row.customer_id);
        const customer = await transaction.account.findUnique({
          where: { id: row.customer_id },
          select: { email: true },
        });
        let enqueued = false;
        if (customer !== null) {
          const formattedTotal = `¥${row.total.toLocaleString("en-US")}`;
          await enqueueEmailInTransaction(transaction, {
            kind: "order_confirmation",
            recipientEmail: customer.email,
            subject: `Order ${detail.orderNumber} confirmed — Hoshizora Camp Supply`,
            bodyText: [
              `Hello ${row.customer_name},`,
              "",
              `Thank you for your order ${detail.orderNumber}. Your payment of ${formattedTotal} has been confirmed.`,
              "",
              "You can view your order details and track its status using the link below.",
            ].join("\n"),
            links: [{ label: "View order", href: `/orders/${detail.orderNumber}` }],
            orderNumber: detail.orderNumber,
          });
          enqueued = true;
        }
        return { status: "processed" as const, orderNumber: event.orderNumber, enqueuedEmail: enqueued };
      }

      let rows: { id: string; number: string }[] = [];
      if (detail.orderNumber !== null) {
        rows = await transaction.$queryRaw<{ id: string; number: string }[]>`
          SELECT id, number
          FROM orders
          WHERE number = ${detail.orderNumber}
          FOR UPDATE
        `;
      } else if (detail.paymentIntentId !== null) {
        rows = await transaction.$queryRaw<{ id: string; number: string }[]>`
          SELECT id, number
          FROM orders
          WHERE payment_intent_id = ${detail.paymentIntentId}
          FOR UPDATE
        `;
      }
      const row = rows[0];
      if (row === undefined) {
        return { status: "ignored" as const, orderNumber: event.orderNumber, enqueuedEmail: false };
      }
      if (detail.kind === "order-refund-failed") {
        await revertFailedRefundInTransaction(transaction, row.id, detail.refundId);
        return { status: "processed" as const, orderNumber: row.number, enqueuedEmail: false };
      }
      const completed = await completeOrderRefundInTransaction(transaction, row.id, detail.refundId);
      return { status: "processed" as const, orderNumber: row.number, enqueuedEmail: completed };
    },
    { timeLimitMs: NOTICE_TIME_LIMIT_MS },
  );

  if (txResult.enqueuedEmail) {
    await drainOutbox().catch(() => {});
  }

  return { status: txResult.status, orderNumber: txResult.orderNumber };
}

export async function acceptPaymentNotice(body: string, signature: string): Promise<NoticeOutcome> {
  const verified = verifyStripeEvent(body, signature);
  if (!verified.ok) {
    return { ok: false, refusal: "not-stripe" };
  }

  const event = verified.event;
  const db = database();
  const recordId = crypto.randomUUID();
  const receivedAt = now();

  let targetRecordId: string = recordId;
  try {
    await db.stripeWebhookEvent.create({
      data: {
        id: recordId,
        stripeEventId: event.eventId,
        eventType: event.eventType,
        orderNumber: event.orderNumber,
        summary: event.summary,
        payload: body,
        status: "ignored",
        error: null,
        receivedAt,
        processedAt: null,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existing = await db.stripeWebhookEvent.findUnique({
        where: { stripeEventId: event.eventId },
        select: { id: true, processedAt: true },
      });
      if (existing === null || existing.processedAt !== null) {
        return { ok: true };
      }
      targetRecordId = existing.id;
    } else {
      throw error;
    }
  }

  try {
    const result = await applyVerifiedStripeEvent(event);
    await db.stripeWebhookEvent.update({
      where: { id: targetRecordId },
      data: {
        status: result.status,
        orderNumber: result.orderNumber,
        error: null,
        processedAt: now(),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await db.stripeWebhookEvent.update({
      where: { id: targetRecordId },
      data: {
        status: "failed",
        error: message,
        processedAt: now(),
      },
    });
  }

  return { ok: true };
}

export async function listWebhookEvents(): Promise<StoredWebhookEvent[]> {
  const rows = await database().stripeWebhookEvent.findMany({
    select: {
      id: true,
      stripeEventId: true,
      eventType: true,
      orderNumber: true,
      summary: true,
      status: true,
      error: true,
      receivedAt: true,
      processedAt: true,
    },
    orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    stripeEventId: row.stripeEventId,
    eventType: row.eventType,
    orderNumber: row.orderNumber,
    summary: row.summary,
    status: row.status as WebhookEventStatus,
    error: row.error,
    receivedAt: row.receivedAt,
    processedAt: row.processedAt,
  }));
}

export async function retryWebhookEvent(eventRecordId: string): Promise<RetryWebhookOutcome> {
  return inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('retry-wh:' || ${eventRecordId}))`;
      const rows = await transaction.$queryRaw<
        { id: string; status: string; payload: string; processed_at: Date | null }[]
      >`
        SELECT id, status, payload, processed_at
        FROM stripe_webhook_events
        WHERE id = ${eventRecordId}
        FOR UPDATE
      `;
      const row = rows[0];
      if (row === undefined) {
        return { ok: false as const, refusal: "event-not-found" as const };
      }
      if (row.status !== "failed" && row.processed_at !== null) {
        return { ok: false as const, refusal: "not-failed" as const };
      }

      try {
        const event = parseStoredStripeEvent(row.payload);
        const result = await applyVerifiedStripeEvent(event);
        await transaction.stripeWebhookEvent.update({
          where: { id: row.id },
          data: {
            status: result.status,
            orderNumber: result.orderNumber,
            error: null,
            processedAt: now(),
          },
        });
        return { ok: true as const, status: result.status };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await transaction.stripeWebhookEvent.update({
          where: { id: row.id },
          data: {
            status: "failed",
            error: message,
            processedAt: now(),
          },
        });
        return { ok: true as const, status: "failed" as const };
      }
    },
    { timeLimitMs: NOTICE_TIME_LIMIT_MS },
  );
}
