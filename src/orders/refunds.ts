import { drainOutbox, enqueueEmailInTransaction } from "@/email";
import { inTransaction, now, type DatabaseClient } from "@/environment";
import { createFullRefund, type RefundOutcome, type RefundRequest } from "@/payments";
import { refundRestockUnits } from "@/stock";
import { toOrderStatus } from "./types";

const REFUND_TIME_LIMIT_MS = 5_000;
const inFlightRefundOrders = new Set<string>();

export type CancelOrderActor =
  | { role: "customer"; customerId: string }
  | { role: "staff" };

export type CancelOrderOutcome =
  | { ok: true; status: "refunded" | "refund_pending"; refundId: string }
  | {
      ok: false;
      refusal:
        | "order-not-found"
        | "not-cancellable"
        | "already-refunded"
        | "refund-in-progress"
        | "no-payment-intent"
        | "stripe-unavailable"
        | "refund-failed";
      detail?: string;
    };

export async function completeOrderRefundInTransaction(
  transaction: DatabaseClient,
  orderId: string,
  refundId: string | null,
): Promise<boolean> {
  const rows = await transaction.$queryRaw<
    {
      id: string;
      number: string;
      customer_id: string;
      customer_name: string;
      total: number;
      status: string;
      refund_id: string | null;
    }[]
  >`
    SELECT id, number, customer_id, customer_name, total, status, refund_id
    FROM orders
    WHERE id = ${orderId}
    FOR UPDATE
  `;
  const row = rows[0];
  if (row === undefined) {
    return false;
  }
  const currentStatus = toOrderStatus(row.status);
  if (currentStatus === "refunded") {
    return false;
  }
  if (currentStatus === "shipped" || currentStatus === "delivered") {
    throw new Error(
      `Cannot complete refund for order ${row.number} in status ${currentStatus}: manual reconciliation required`,
    );
  }
  if (currentStatus !== "refund_pending" && currentStatus !== "paid") {
    return false;
  }

  const lines = await transaction.orderLine.findMany({
    where: { orderId: row.id },
    orderBy: { position: "asc" },
    select: { variantId: true, quantity: true },
  });

  await transaction.order.update({
    where: { id: row.id },
    data: {
      status: "refunded",
      refundId: refundId ?? row.refund_id,
      refundedAt: now(),
    },
  });

  await refundRestockUnits(
    transaction,
    row.id,
    lines.map((line) => ({ variantId: line.variantId, units: line.quantity })),
  );

  const customer = await transaction.account.findUnique({
    where: { id: row.customer_id },
    select: { email: true },
  });
  if (customer !== null) {
    const formattedTotal = `¥${row.total.toLocaleString("en-US")}`;
    await enqueueEmailInTransaction(transaction, {
      kind: "order_refund",
      recipientEmail: customer.email,
      subject: `Order ${row.number} cancelled and refunded — Hoshizora Camp Supply`,
      bodyText: [
        `Hello ${row.customer_name},`,
        "",
        `Your order ${row.number} has been cancelled and a full refund of ${formattedTotal} has been processed.`,
        "",
        "You can review your order status using the link below.",
      ].join("\n"),
      links: [{ label: "View order", href: `/orders/${row.number}` }],
      orderNumber: row.number,
    });
  }

  return true;
}

export async function revertFailedRefundInTransaction(
  transaction: DatabaseClient,
  orderId: string,
  refundId?: string | null,
): Promise<boolean> {
  const rows = await transaction.$queryRaw<{ id: string; status: string; refund_id: string | null }[]>`
    SELECT id, status, refund_id
    FROM orders
    WHERE id = ${orderId}
    FOR UPDATE
  `;
  const row = rows[0];
  if (row === undefined || toOrderStatus(row.status) !== "refund_pending") {
    return false;
  }
  if (row.refund_id !== null && refundId !== undefined && refundId !== null && row.refund_id !== refundId) {
    return false;
  }
  await transaction.order.update({
    where: { id: row.id },
    data: {
      status: "paid",
      refundId: null,
    },
  });
  return true;
}

export async function cancelAndRefundOrder(options: {
  orderNumber: string;
  actor: CancelOrderActor;
  refundExecutor?: (request: RefundRequest) => Promise<RefundOutcome>;
}): Promise<CancelOrderOutcome> {
  const { orderNumber } = options;
  if (inFlightRefundOrders.has(orderNumber)) {
    return { ok: false, refusal: "refund-in-progress" };
  }
  inFlightRefundOrders.add(orderNumber);
  try {
    return await cancelAndRefundOrderInner(options);
  } finally {
    inFlightRefundOrders.delete(orderNumber);
  }
}

async function cancelAndRefundOrderInner(options: {
  orderNumber: string;
  actor: CancelOrderActor;
  refundExecutor?: (request: RefundRequest) => Promise<RefundOutcome>;
}): Promise<CancelOrderOutcome> {
  const { orderNumber, actor } = options;
  const executor = options.refundExecutor ?? createFullRefund;

  const startOutcome = await inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('refund:' || ${orderNumber}))`;
      const rows = await transaction.$queryRaw<
        {
          id: string;
          customer_id: string;
          status: string;
          payment_intent_id: string | null;
          refund_id: string | null;
          refund_attempt: number;
        }[]
      >`
        SELECT id, customer_id, status, payment_intent_id, refund_id, refund_attempt
        FROM orders
        WHERE number = ${orderNumber}
        FOR UPDATE
      `;
      const row = rows[0];
      if (row === undefined) {
        return { ok: false as const, refusal: "order-not-found" as const };
      }
      if (actor.role === "customer" && row.customer_id !== actor.customerId) {
        return { ok: false as const, refusal: "order-not-found" as const };
      }

      const currentStatus = toOrderStatus(row.status);
      if (currentStatus === "refunded") {
        return { ok: false as const, refusal: "already-refunded" as const };
      }
      if (currentStatus === "refund_pending" && row.refund_id !== null) {
        return { ok: false as const, refusal: "refund-in-progress" as const };
      }
      if (currentStatus !== "paid" && currentStatus !== "refund_pending") {
        return { ok: false as const, refusal: "not-cancellable" as const };
      }
      if (row.payment_intent_id === null || row.payment_intent_id.length === 0) {
        return { ok: false as const, refusal: "no-payment-intent" as const };
      }

      const nextAttempt = currentStatus === "paid" ? row.refund_attempt + 1 : Math.max(1, row.refund_attempt);
      await transaction.order.update({
        where: { id: row.id },
        data: { status: "refund_pending", refundAttempt: nextAttempt },
      });

      return {
        ok: true as const,
        orderId: row.id,
        paymentIntentId: row.payment_intent_id,
        refundAttempt: nextAttempt,
      };
    },
    { timeLimitMs: REFUND_TIME_LIMIT_MS },
  );

  if (!startOutcome.ok) {
    return startOutcome;
  }

  const idempotencyKey =
    startOutcome.refundAttempt <= 1
      ? `refund-${startOutcome.orderId}`
      : `refund-${startOutcome.orderId}-${String(startOutcome.refundAttempt)}`;

  const refundOutcome = await executor({
    paymentIntentId: startOutcome.paymentIntentId,
    orderNumber,
    idempotencyKey,
  });

  if (!refundOutcome.ok) {
    console.error(`Stripe refund failed for order ${orderNumber} (${refundOutcome.refusal}): ${refundOutcome.detail}`);
    await inTransaction(
      async (transaction) => {
        const rows = await transaction.$queryRaw<{ id: string; status: string; refund_id: string | null }[]>`
          SELECT id, status, refund_id
          FROM orders
          WHERE id = ${startOutcome.orderId}
          FOR UPDATE
        `;
        const row = rows[0];
        if (row !== undefined && row.status === "refund_pending" && row.refund_id === null) {
          await transaction.order.update({
            where: { id: row.id },
            data: { status: "paid" },
          });
        }
      },
      { timeLimitMs: REFUND_TIME_LIMIT_MS },
    );
    return {
      ok: false,
      refusal: refundOutcome.refusal,
      detail: refundOutcome.detail,
    };
  }

  if (refundOutcome.status === "succeeded") {
    await inTransaction(
      async (transaction) => {
        await completeOrderRefundInTransaction(transaction, startOutcome.orderId, refundOutcome.refundId);
      },
      { timeLimitMs: REFUND_TIME_LIMIT_MS },
    );
    await drainOutbox().catch((error: unknown) => {
      console.warn("Outbox drain failed after refund completion:", error instanceof Error ? error.message : String(error));
    });
    return { ok: true, status: "refunded", refundId: refundOutcome.refundId };
  }

  const postStatus = await inTransaction(
    async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string; status: string }[]>`
        SELECT id, status
        FROM orders
        WHERE id = ${startOutcome.orderId}
        FOR UPDATE
      `;
      const row = rows[0];
      if (row !== undefined && row.status === "refund_pending") {
        await transaction.order.update({
          where: { id: row.id },
          data: { refundId: refundOutcome.refundId },
        });
        return "refund_pending" as const;
      }
      return row?.status ?? "refund_pending";
    },
    { timeLimitMs: REFUND_TIME_LIMIT_MS },
  );

  if (postStatus === "refunded") {
    return { ok: true, status: "refunded", refundId: refundOutcome.refundId };
  }
  if (postStatus === "paid") {
    return { ok: false, refusal: "refund-failed", detail: "Refund was reverted before completion." };
  }

  return { ok: true, status: "refund_pending", refundId: refundOutcome.refundId };
}
