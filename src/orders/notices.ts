import crypto from "node:crypto";
import { emptyCart } from "@/cart";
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

  let resolvedOrderNumber: string | null = event.orderNumber;

  await inTransaction(
    async (transaction) => {
      if (detail.kind === "order-paid" || detail.kind === "order-expired") {
        const rows = await transaction.$queryRaw<{ id: string; customer_id: string; status: string }[]>`
          SELECT id, customer_id, status
          FROM orders
          WHERE number = ${detail.orderNumber}
          FOR UPDATE
        `;
        const row = rows[0];
        if (row === undefined || row.status !== "pending") {
          return;
        }

        if (detail.kind === "order-expired") {
          await transaction.order.update({
            where: { id: row.id },
            data: { status: "cancelled" },
          });
          await releaseHeldUnits(transaction, row.id);
          return;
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
        return;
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
        return;
      }
      resolvedOrderNumber = row.number;
      if (detail.kind === "order-refund-failed") {
        await revertFailedRefundInTransaction(transaction, row.id);
      } else {
        await completeOrderRefundInTransaction(transaction, row.id, detail.refundId);
      }
    },
    { timeLimitMs: NOTICE_TIME_LIMIT_MS },
  );

  return { status: "processed", orderNumber: resolvedOrderNumber };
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
      return { ok: true };
    }
    throw error;
  }

  try {
    const result = await applyVerifiedStripeEvent(event);
    await db.stripeWebhookEvent.update({
      where: { id: recordId },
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
      where: { id: recordId },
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
  const db = database();
  const existing = await db.stripeWebhookEvent.findUnique({
    where: { id: eventRecordId },
  });
  if (existing === null) {
    return { ok: false, refusal: "event-not-found" };
  }
  if (existing.status !== "failed") {
    return { ok: false, refusal: "not-failed" };
  }

  try {
    const event = parseStoredStripeEvent(existing.payload);
    const result = await applyVerifiedStripeEvent(event);
    await db.stripeWebhookEvent.update({
      where: { id: existing.id },
      data: {
        status: result.status,
        orderNumber: result.orderNumber,
        error: null,
        processedAt: now(),
      },
    });
    return { ok: true, status: result.status };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await db.stripeWebhookEvent.update({
      where: { id: existing.id },
      data: {
        status: "failed",
        error: message,
        processedAt: now(),
      },
    });
    return { ok: true, status: "failed" };
  }
}
