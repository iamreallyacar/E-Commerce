import { database, inTransaction, now, type DatabaseClient } from "@/environment";
import { expirePaymentPage, readPaymentPageState, type StripeRefusal } from "@/payments";
import { releaseHeldUnits } from "@/stock";

export const PAYMENT_HOLD_MS = 30 * 60 * 1000;
const EXPIRY_TIME_LIMIT_MS = 10_000;

export interface ExpirePendingOptions {
  readPageState?: (
    reference: string,
  ) => Promise<{ ok: true; state: "open" | "complete" | "expired" } | StripeRefusal>;
  expirePage?: (reference: string) => Promise<{ ok: true } | StripeRefusal>;
}

export async function expireStripePaymentPages(references: string[]): Promise<void> {
  for (const reference of references) {
    if (!reference.startsWith("cs_")) {
      continue;
    }
    try {
      const outcome = await expirePaymentPage(reference);
      if (!outcome.ok) {
        console.warn(`Failed to expire Stripe Checkout session ${reference}: ${outcome.detail}`);
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.warn(`Unexpected error expiring Stripe Checkout session ${reference}: ${detail}`);
    }
  }
}

export async function cancelPriorPendingOrders(transaction: DatabaseClient, customerId: string): Promise<string[]> {
  const rows = await transaction.$queryRaw<{ id: string; payment_page_reference: string | null }[]>`
    SELECT id, payment_page_reference
    FROM orders
    WHERE customer_id = ${customerId} AND status = 'pending'
    ORDER BY id ASC
    FOR UPDATE
  `;
  const references: string[] = [];
  for (const row of rows) {
    await transaction.order.update({
      where: { id: row.id },
      data: { status: "cancelled" },
    });
    await releaseHeldUnits(transaction, row.id);
    if (row.payment_page_reference !== null) {
      references.push(row.payment_page_reference);
    }
  }
  return references;
}

export async function expirePendingOrders(
  referenceTime?: Date,
  options?: ExpirePendingOptions,
): Promise<number> {
  const current = referenceTime ?? now();
  const cutoff = new Date(current.getTime() - PAYMENT_HOLD_MS);
  const readState = options?.readPageState ?? readPaymentPageState;
  const expirePage = options?.expirePage ?? expirePaymentPage;

  const candidates = await database().order.findMany({
    where: {
      status: "pending",
      startedAt: { lte: cutoff },
    },
    select: { id: true, paymentPageReference: true },
    orderBy: { id: "asc" },
  });

  if (candidates.length === 0) {
    return 0;
  }

  const eligibleIds: string[] = [];
  for (const candidate of candidates) {
    const ref = candidate.paymentPageReference;
    if (ref !== null && ref.startsWith("cs_")) {
      const stateOutcome = await readState(ref);
      if (!stateOutcome.ok) {
        if (!stateOutcome.detail.includes("No such checkout.session")) {
          console.warn(`Deferring expiry for order ${candidate.id}; could not read session ${ref}: ${stateOutcome.detail}`);
          continue;
        }
      } else {
        if (stateOutcome.state === "complete") {
          continue;
        }
        if (stateOutcome.state === "open") {
          const expireOutcome = await expirePage(ref);
          if (!expireOutcome.ok) {
            console.warn(`Deferring expiry for order ${candidate.id}; could not expire open session ${ref}: ${expireOutcome.detail}`);
            continue;
          }
        }
      }
    }
    eligibleIds.push(candidate.id);
  }

  if (eligibleIds.length === 0) {
    return 0;
  }

  return inTransaction(
    async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string }[]>`
        SELECT id
        FROM orders
        WHERE id = ANY(${eligibleIds}::text[])
          AND status = 'pending'
          AND started_at <= ${cutoff}
        ORDER BY id ASC
        FOR UPDATE
      `;
      for (const row of rows) {
        await transaction.order.update({
          where: { id: row.id },
          data: { status: "cancelled" },
        });
        await releaseHeldUnits(transaction, row.id);
      }
      return rows.length;
    },
    { timeLimitMs: EXPIRY_TIME_LIMIT_MS },
  );
}
