import type { StripeRefusal } from "./payment-pages";
import { stripeClient } from "./stripe-client";

export interface RefundRequest {
  paymentIntentId: string;
  orderNumber: string;
  idempotencyKey: string;
}

export type RefundOutcome =
  | { ok: true; refundId: string; status: "succeeded" | "pending" }
  | StripeRefusal
  | { ok: false; refusal: "refund-failed"; detail: string };

export async function createFullRefund(request: RefundRequest): Promise<RefundOutcome> {
  try {
    const refund = await stripeClient().refunds.create(
      {
        payment_intent: request.paymentIntentId,
        metadata: { order_number: request.orderNumber },
      },
      { idempotencyKey: request.idempotencyKey },
    );
    if (refund.status === "succeeded") {
      return { ok: true, refundId: refund.id, status: "succeeded" };
    }
    if (refund.status === "pending") {
      return { ok: true, refundId: refund.id, status: "pending" };
    }
    return {
      ok: false,
      refusal: "refund-failed",
      detail: `Stripe refund returned status: ${String(refund.status)}`,
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { ok: false, refusal: "stripe-unavailable", detail };
  }
}
