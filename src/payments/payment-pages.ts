import { now } from "@/environment";
import { sessionExpiry } from "./session-expiry";
import { stripeClient } from "./stripe-client";

export interface PaymentPageRequest {
  orderNumber: string;
  lines: { name: string; quantity: number; price: number }[];
  total: number;
  endsAt: Date;
  successAddress: string;
  leaveAddress: string;
}

export type StripeRefusal = { ok: false; refusal: "stripe-unavailable"; detail: string };

function stripeUnavailable(error: unknown): StripeRefusal {
  const detail = error instanceof Error ? error.message : String(error);
  return { ok: false, refusal: "stripe-unavailable", detail };
}

export async function openPaymentPage(
  request: PaymentPageRequest,
): Promise<{ ok: true; reference: string; address: string } | StripeRefusal> {
  if (request.lines.length === 0) {
    throw new Error("Payment page request must have at least one line");
  }
  const computedTotal = request.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  if (computedTotal !== request.total) {
    throw new Error(`Payment page total ${String(request.total)} does not match lines sum ${String(computedTotal)}`);
  }

  try {
    const session = await stripeClient().checkout.sessions.create(
      {
        mode: "payment",
        line_items: request.lines.map((line) => ({
          price_data: {
            currency: "jpy",
            unit_amount: line.price,
            product_data: { name: line.name },
          },
          quantity: line.quantity,
        })),
        client_reference_id: request.orderNumber,
        metadata: { order_number: request.orderNumber },
        success_url: request.successAddress,
        cancel_url: request.leaveAddress,
        adaptive_pricing: { enabled: false },
        expires_at: sessionExpiry(request.endsAt, now()),
      },
      { idempotencyKey: `checkout-${request.orderNumber}` },
    );

    if (session.url === null) {
      return { ok: false, refusal: "stripe-unavailable", detail: "Stripe returned a Checkout Session with no url" };
    }
    return { ok: true, reference: session.id, address: session.url };
  } catch (error) {
    return stripeUnavailable(error);
  }
}

export async function readPaymentPageState(
  reference: string,
): Promise<{ ok: true; state: "open" | "complete" | "expired" } | StripeRefusal> {
  try {
    const session = await stripeClient().checkout.sessions.retrieve(reference);
    switch (session.status) {
      case "open":
        return { ok: true, state: "open" };
      case "complete":
        return { ok: true, state: "complete" };
      case "expired":
        return { ok: true, state: "expired" };
      default:
        return {
          ok: false,
          refusal: "stripe-unavailable",
          detail: `Stripe returned unexpected Checkout Session status: ${String(session.status)}`,
        };
    }
  } catch (error) {
    return stripeUnavailable(error);
  }
}

export async function expirePaymentPage(reference: string): Promise<{ ok: true } | StripeRefusal> {
  try {
    await stripeClient().checkout.sessions.expire(reference);
    return { ok: true };
  } catch (error) {
    return stripeUnavailable(error);
  }
}
