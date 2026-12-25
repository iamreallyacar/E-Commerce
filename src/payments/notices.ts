import Stripe from "stripe";
import { settings } from "@/environment";

export type VerifiedNotice =
  | { kind: "order-paid"; orderNumber: string; reference: string }
  | { kind: "order-expired"; orderNumber: string; reference: string }
  | { kind: "other" };

export type VerifiedNoticeDetail =
  | { kind: "order-paid"; orderNumber: string; reference: string; paymentIntentId: string | null }
  | { kind: "order-expired"; orderNumber: string; reference: string }
  | { kind: "order-refunded"; orderNumber: string | null; paymentIntentId: string | null; refundId: string | null }
  | { kind: "order-refund-failed"; orderNumber: string | null; paymentIntentId: string | null; refundId: string | null }
  | { kind: "other" };

export interface VerifiedStripeEvent {
  eventId: string;
  eventType: string;
  orderNumber: string | null;
  summary: string;
  detail: VerifiedNoticeDetail;
}

function extractId(value: string | { id: string } | null | undefined): string | null {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  if (value !== null && typeof value === "object" && typeof value.id === "string" && value.id.length > 0) {
    return value.id;
  }
  return null;
}

function isValidStripeEventShape(event: unknown): event is Stripe.Event {
  if (event === null || typeof event !== "object") {
    return false;
  }
  const candidate = event as { id?: unknown; type?: unknown; data?: unknown };
  if (typeof candidate.id !== "string" || candidate.id.trim().length === 0) {
    return false;
  }
  if (typeof candidate.type !== "string" || candidate.type.trim().length === 0) {
    return false;
  }
  if (
    candidate.data !== undefined &&
    (candidate.data === null || typeof candidate.data !== "object")
  ) {
    return false;
  }
  return true;
}

export function interpretStripeEvent(event: Stripe.Event): VerifiedStripeEvent {
  const rawData = (event as unknown as { data?: { object?: unknown } | null }).data;
  const dataObject =
    rawData !== null && rawData !== undefined && typeof rawData === "object"
      ? rawData.object
      : undefined;

  if (event.type === "checkout.session.completed") {
    if (dataObject === null || dataObject === undefined || typeof dataObject !== "object") {
      return {
        eventId: event.id,
        eventType: event.type,
        orderNumber: null,
        summary: "Checkout session completed with missing payload object",
        detail: { kind: "other" },
      };
    }
    const session = dataObject as Stripe.Checkout.Session;
    const orderNumber = session.client_reference_id ?? session.metadata?.order_number ?? null;
    const paymentIntentId = extractId(session.payment_intent);
    if (session.payment_status === "paid" && orderNumber !== null && orderNumber.length > 0) {
      return {
        eventId: event.id,
        eventType: event.type,
        orderNumber,
        summary: `Checkout completed for ${orderNumber} (${session.id})`,
        detail: { kind: "order-paid", orderNumber, reference: session.id, paymentIntentId },
      };
    }
    return {
      eventId: event.id,
      eventType: event.type,
      orderNumber: orderNumber && orderNumber.length > 0 ? orderNumber : null,
      summary: `Checkout session completed with payment_status=${String(session.payment_status)}`,
      detail: { kind: "other" },
    };
  }

  if (event.type === "checkout.session.expired") {
    if (dataObject !== null && dataObject !== undefined && typeof dataObject === "object") {
      const session = dataObject as Stripe.Checkout.Session;
      const orderNumber = session.client_reference_id ?? session.metadata?.order_number ?? null;
      if (orderNumber !== null && orderNumber.length > 0) {
        return {
          eventId: event.id,
          eventType: event.type,
          orderNumber,
          summary: `Checkout expired for ${orderNumber} (${session.id})`,
          detail: { kind: "order-expired", orderNumber, reference: session.id },
        };
      }
    }
  }

  if (event.type === "charge.refunded") {
    if (dataObject !== null && dataObject !== undefined && typeof dataObject === "object") {
      const charge = dataObject as Stripe.Charge;
      const paymentIntentId = extractId(charge.payment_intent);
      const metadata = (charge as unknown as { metadata?: Record<string, string | undefined> }).metadata;
      const orderNumber = metadata?.order_number ?? null;
      const refundId = charge.refunds?.data[0]?.id ?? null;
      if (charge.refunded && (paymentIntentId !== null || (orderNumber !== null && orderNumber.length > 0))) {
        return {
          eventId: event.id,
          eventType: event.type,
          orderNumber: orderNumber && orderNumber.length > 0 ? orderNumber : null,
          summary: `Charge refunded${orderNumber ? ` for ${orderNumber}` : paymentIntentId ? ` (${paymentIntentId})` : ""}`,
          detail: {
            kind: "order-refunded",
            orderNumber: orderNumber && orderNumber.length > 0 ? orderNumber : null,
            paymentIntentId,
            refundId,
          },
        };
      }
    }
  }

  if (
    event.type === "refund.updated" ||
    event.type === "charge.refund.updated" ||
    event.type === "refund.failed"
  ) {
    if (dataObject !== null && dataObject !== undefined && typeof dataObject === "object") {
      const refund = dataObject as Stripe.Refund;
      const paymentIntentId = extractId(refund.payment_intent);
      const orderNumber = refund.metadata?.order_number ?? null;
      const normalizedOrderNumber = orderNumber && orderNumber.length > 0 ? orderNumber : null;
      if (paymentIntentId !== null || normalizedOrderNumber !== null) {
        if (event.type === "refund.failed" || refund.status === "failed" || refund.status === "canceled") {
          return {
            eventId: event.id,
            eventType: event.type,
            orderNumber: normalizedOrderNumber,
            summary: `Refund ${refund.id} ${event.type === "refund.failed" ? "failed" : String(refund.status)}${normalizedOrderNumber ? ` for ${normalizedOrderNumber}` : ""}`,
            detail: {
              kind: "order-refund-failed",
              orderNumber: normalizedOrderNumber,
              paymentIntentId,
              refundId: refund.id,
            },
          };
        }
        if (refund.status === "succeeded") {
          return {
            eventId: event.id,
            eventType: event.type,
            orderNumber: normalizedOrderNumber,
            summary: `Refund ${refund.id} succeeded${normalizedOrderNumber ? ` for ${normalizedOrderNumber}` : ""}`,
            detail: {
              kind: "order-refunded",
              orderNumber: normalizedOrderNumber,
              paymentIntentId,
              refundId: refund.id,
            },
          };
        }
      }
    }
  }

  return {
    eventId: event.id,
    eventType: event.type,
    orderNumber: null,
    summary: `Unhandled Stripe event ${event.type}`,
    detail: { kind: "other" },
  };
}

export function verifyStripeEvent(
  body: string,
  signature: string,
  webhookSecret?: string,
): { ok: true; event: VerifiedStripeEvent } | { ok: false; refusal: "not-stripe" } {
  if (signature.length === 0) {
    return { ok: false, refusal: "not-stripe" };
  }
  const secret = webhookSecret ?? settings().stripeWebhookSecret;
  let event: Stripe.Event;
  try {
    event = Stripe.webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn("Rejected Stripe webhook signature:", reason);
    return { ok: false, refusal: "not-stripe" };
  }
  if (!isValidStripeEventShape(event)) {
    console.warn("Rejected malformed Stripe webhook event payload");
    return { ok: false, refusal: "not-stripe" };
  }
  return { ok: true, event: interpretStripeEvent(event) };
}

export function parseStoredStripeEvent(rawPayload: string): VerifiedStripeEvent {
  const parsed: unknown = JSON.parse(rawPayload);
  if (!isValidStripeEventShape(parsed)) {
    throw new Error("Stored Stripe webhook event has invalid shape");
  }
  return interpretStripeEvent(parsed);
}

export function verifyNotice(
  body: string,
  signature: string,
  webhookSecret?: string,
): { ok: true; notice: VerifiedNotice } | { ok: false; refusal: "not-stripe" } {
  const verified = verifyStripeEvent(body, signature, webhookSecret);
  if (!verified.ok) {
    return verified;
  }
  const { detail } = verified.event;
  if (detail.kind === "order-paid") {
    return { ok: true, notice: { kind: "order-paid", orderNumber: detail.orderNumber, reference: detail.reference } };
  }
  if (detail.kind === "order-expired") {
    return { ok: true, notice: { kind: "order-expired", orderNumber: detail.orderNumber, reference: detail.reference } };
  }
  return { ok: true, notice: { kind: "other" } };
}
