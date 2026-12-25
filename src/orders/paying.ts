import { randomUUID } from "node:crypto";
import { customerContact } from "@/accounts";
import { cartForPaying, type CheckedCart } from "@/cart";
import { inTransaction, now, type DatabaseClient } from "@/environment";
import { openPaymentPage, type PaymentPageRequest, type StripeRefusal } from "@/payments";
import { holdUnits, releaseHeldUnits } from "@/stock";
import { cancelPriorPendingOrders, expirePendingOrders, expireStripePaymentPages, PAYMENT_HOLD_MS } from "./expiry";
import { generateOrderNumber } from "./order-numbers";
import type { ShippingAddress } from "./types";

const PAYING_TIME_LIMIT_MS = 20_000;
const PAYING_LOCK_KEY = 46_039n;
const MAX_NUMBER_ATTEMPTS = 5;

export interface StartPayingRequest {
  customerId: string;
  shippingAddress: ShippingAddress;
  successAddress: string;
  leaveAddress: string;
  paymentPageOpener?: (
    request: PaymentPageRequest,
  ) => Promise<{ ok: true; reference: string; address: string } | StripeRefusal>;
}

export type StartPayingOutcome =
  | { ok: true; paymentPageAddress: string; orderNumber: string }
  | { ok: false; refusal: "cart-cannot-be-bought"; cart: CheckedCart }
  | { ok: false; refusal: "payment-not-possible" };

class RollbackRefusal extends Error {
  constructor(readonly outcome: Exclude<StartPayingOutcome, { ok: true }>) {
    super("Rollback refusal");
  }
}

async function insertOrderWithUniqueNumber(
  transaction: DatabaseClient,
  orderId: string,
  request: StartPayingRequest,
  customerName: string,
  total: number,
  startedAt: Date,
): Promise<string> {
  const { shippingAddress } = request;
  for (let attempt = 0; attempt < MAX_NUMBER_ATTEMPTS; attempt++) {
    const candidate = generateOrderNumber();
    const inserted = await transaction.$queryRaw<{ id: string }[]>`
      INSERT INTO orders (
        id, number, customer_id, customer_name,
        ship_postcode, ship_prefecture, ship_city, ship_street, ship_building,
        total, status, payment_page_reference, started_at, paid_at
      )
      VALUES (
        ${orderId}, ${candidate}, ${request.customerId}, ${customerName},
        ${shippingAddress.postcode}, ${shippingAddress.prefecture}, ${shippingAddress.city},
        ${shippingAddress.street}, ${shippingAddress.building},
        ${total}, 'pending', ${null}, ${startedAt}, ${null}
      )
      ON CONFLICT (number) DO NOTHING
      RETURNING id
    `;
    if (inserted.length > 0) {
      return candidate;
    }
  }
  throw new Error(`Failed to generate a unique order number after ${String(MAX_NUMBER_ATTEMPTS)} attempts`);
}

export async function startPaying(request: StartPayingRequest): Promise<StartPayingOutcome> {
  await expirePendingOrders();
  let reserved: {
    orderId: string;
    orderNumber: string;
    lines: { name: string; quantity: number; price: number }[];
    subtotal: number;
    endsAt: Date;
    priorReferences: string[];
  };
  try {
    reserved = await inTransaction(
      async (transaction) => {
        await transaction.$executeRaw`SELECT pg_advisory_xact_lock_shared(${PAYING_LOCK_KEY})`;
        await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('pay:' || ${request.customerId}))`;

        const priorReferences = await cancelPriorPendingOrders(transaction, request.customerId);

        const cart = await cartForPaying(transaction, request.customerId);
        if (!cart.canCheckOut) {
          throw new RollbackRefusal({ ok: false, refusal: "cart-cannot-be-bought", cart });
        }

        const contact = await customerContact(transaction, request.customerId);
        if (!contact.ok) {
          throw new Error(`Customer account not found when starting to pay: ${request.customerId}`);
        }

        const startedAt = now();
        const orderId = randomUUID();
        const orderNumber = await insertOrderWithUniqueNumber(
          transaction,
          orderId,
          request,
          contact.name,
          cart.subtotal,
          startedAt,
        );

        await transaction.orderLine.createMany({
          data: cart.lines.map((line, position) => ({
            orderId,
            position,
            productId: line.productId,
            variantId: line.variantId,
            name: line.name,
            variantLabel: line.variantLabel,
            sku: line.sku,
            quantity: line.quantity,
            price: line.price,
          })),
        });

        const hold = await holdUnits(
          transaction,
          orderId,
          request.customerId,
          cart.lines.map((line) => ({ variantId: line.variantId, units: line.quantity })),
        );
        if (!hold.ok) {
          throw new Error(`Unexpected hold refusal under CON-10 lock for variant ${hold.variantId}`);
        }

        const endsAt = new Date(startedAt.getTime() + PAYMENT_HOLD_MS);
        return {
          orderId,
          orderNumber,
          lines: cart.lines.map((line) => ({
            name: `${line.name} (${line.variantLabel})`,
            quantity: line.quantity,
            price: line.price,
          })),
          subtotal: cart.subtotal,
          endsAt,
          priorReferences,
        };
      },
      { timeLimitMs: PAYING_TIME_LIMIT_MS },
    );
  } catch (error) {
    if (error instanceof RollbackRefusal) {
      return error.outcome;
    }
    throw error;
  }

  if (reserved.priorReferences.length > 0) {
    await expireStripePaymentPages(reserved.priorReferences);
  }

  const opener = request.paymentPageOpener ?? openPaymentPage;
  const page = await opener({
    orderNumber: reserved.orderNumber,
    lines: reserved.lines,
    total: reserved.subtotal,
    endsAt: reserved.endsAt,
    successAddress: request.successAddress.replace("{ORDER_NUMBER}", reserved.orderNumber),
    leaveAddress: request.leaveAddress,
  });
  if (!page.ok) {
    console.error("Failed to open payment page:", page.detail);
    await inTransaction(
      async (transaction) => {
        const updated = await transaction.order.updateMany({
          where: { id: reserved.orderId, status: "pending" },
          data: { status: "cancelled" },
        });
        if (updated.count > 0) {
          await releaseHeldUnits(transaction, reserved.orderId);
        }
      },
      { timeLimitMs: PAYING_TIME_LIMIT_MS },
    );
    return { ok: false, refusal: "payment-not-possible" };
  }

  const attached = await inTransaction(
    async (transaction) => {
      const updated = await transaction.order.updateMany({
        where: { id: reserved.orderId, status: "pending" },
        data: { paymentPageReference: page.reference },
      });
      return updated.count > 0;
    },
    { timeLimitMs: PAYING_TIME_LIMIT_MS },
  );

  if (!attached) {
    await expireStripePaymentPages([page.reference]);
    return { ok: false, refusal: "payment-not-possible" };
  }

  return { ok: true, paymentPageAddress: page.address, orderNumber: reserved.orderNumber };
}
