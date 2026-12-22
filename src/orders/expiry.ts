import { inTransaction, now, type DatabaseClient } from "@/environment";
import { expirePaymentPage } from "@/payments";
import { releaseHeldUnits } from "@/stock";

export const PAYMENT_HOLD_MS = 30 * 60 * 1000;
const EXPIRY_TIME_LIMIT_MS = 10_000;

export async function expireStripePaymentPages(references: string[]): Promise<void> {
  for (const reference of references) {
    if (!reference.startsWith("cs_")) {
      continue;
    }
    await expirePaymentPage(reference).catch(() => {});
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

export async function expirePendingOrders(referenceTime?: Date): Promise<number> {
  const current = referenceTime ?? now();
  const cutoff = new Date(current.getTime() - PAYMENT_HOLD_MS);

  const expired = await inTransaction(
    async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string; payment_page_reference: string | null }[]>`
        SELECT id, payment_page_reference
        FROM orders
        WHERE status = 'pending' AND started_at <= ${cutoff}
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
      return { count: rows.length, references };
    },
    { timeLimitMs: EXPIRY_TIME_LIMIT_MS },
  );

  if (expired.references.length > 0) {
    await expireStripePaymentPages(expired.references);
  }

  return expired.count;
}
