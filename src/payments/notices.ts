import Stripe from "stripe";
import { settings } from "@/environment";

export type VerifiedNotice =
  | { kind: "order-paid"; orderNumber: string; reference: string }
  | { kind: "order-expired"; orderNumber: string; reference: string }
  | { kind: "other" };

export function verifyNotice(
  body: string,
  signature: string,
  webhookSecret?: string,
): { ok: true; notice: VerifiedNotice } | { ok: false; refusal: "not-stripe" } {
  if (signature.length === 0) {
    return { ok: false, refusal: "not-stripe" };
  }
  const secret = webhookSecret ?? settings().stripeWebhookSecret;
  let event: Stripe.Event;
  try {
    event = Stripe.webhooks.constructEvent(body, signature, secret);
  } catch {
    return { ok: false, refusal: "not-stripe" };
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const orderNumber = session.client_reference_id ?? session.metadata?.order_number ?? null;
    if (session.payment_status === "paid" && orderNumber !== null && orderNumber.length > 0) {
      return { ok: true, notice: { kind: "order-paid", orderNumber, reference: session.id } };
    }
  }
  if (event.type === "checkout.session.expired") {
    const session = event.data.object;
    const orderNumber = session.client_reference_id ?? session.metadata?.order_number ?? null;
    if (orderNumber !== null && orderNumber.length > 0) {
      return { ok: true, notice: { kind: "order-expired", orderNumber, reference: session.id } };
    }
  }
  return { ok: true, notice: { kind: "other" } };
}
