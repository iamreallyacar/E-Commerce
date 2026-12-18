import { emptyCart } from "@/cart";
import { inTransaction, now } from "@/environment";
import { verifyNotice } from "@/payments";
import { releaseHeldUnits, sellHeldUnits } from "@/stock";

const NOTICE_TIME_LIMIT_MS = 5_000;

export type NoticeOutcome = { ok: true } | { ok: false; refusal: "not-stripe" };

export async function acceptPaymentNotice(body: string, signature: string): Promise<NoticeOutcome> {
  const verified = verifyNotice(body, signature);
  if (!verified.ok) {
    return { ok: false, refusal: "not-stripe" };
  }
  if (verified.notice.kind === "other") {
    return { ok: true };
  }

  const { kind, orderNumber } = verified.notice;
  await inTransaction(
    async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string; customer_id: string; status: string }[]>`
        SELECT id, customer_id, status
        FROM orders
        WHERE number = ${orderNumber}
        FOR UPDATE
      `;
      const row = rows[0];
      if (row === undefined || row.status !== "pending") {
        return;
      }

      if (kind === "order-expired") {
        await transaction.order.update({
          where: { id: row.id },
          data: { status: "cancelled" },
        });
        await releaseHeldUnits(transaction, row.id);
        return;
      }

      await transaction.order.update({
        where: { id: row.id },
        data: { status: "paid", paidAt: now() },
      });
      await sellHeldUnits(transaction, row.id);
      await emptyCart(transaction, row.customer_id);
    },
    { timeLimitMs: NOTICE_TIME_LIMIT_MS },
  );

  return { ok: true };
}
