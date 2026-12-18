import { inTransaction, now, type DatabaseClient } from "@/environment";
import { releaseHeldUnits } from "@/stock";

export const PAYMENT_HOLD_MS = 30 * 60 * 1000;
const EXPIRY_TIME_LIMIT_MS = 10_000;

export async function cancelPriorPendingOrders(transaction: DatabaseClient, customerId: string): Promise<number> {
  const rows = await transaction.$queryRaw<{ id: string }[]>`
    SELECT id
    FROM orders
    WHERE customer_id = ${customerId} AND status = 'pending'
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
}

export async function expirePendingOrders(referenceTime?: Date): Promise<number> {
  const current = referenceTime ?? now();
  const cutoff = new Date(current.getTime() - PAYMENT_HOLD_MS);

  return inTransaction(
    async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string }[]>`
        SELECT id
        FROM orders
        WHERE status = 'pending' AND started_at <= ${cutoff}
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
