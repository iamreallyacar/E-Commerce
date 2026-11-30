import { database } from "@/environment";
import { readPaymentPageState } from "@/payments";
import { statusMessage } from "./status-messages";
import type { OrderStatus, ShownOrder } from "./types";

export type OrderOutcome = { ok: true; order: ShownOrder } | { ok: false; refusal: "order-not-found" };

function toOrderStatus(value: string): OrderStatus {
  switch (value) {
    case "pending":
    case "paid":
    case "shipped":
    case "delivered":
    case "cancelled":
      return value;
    default:
      throw new Error(`Unexpected order status in database: ${value}`);
  }
}

/** Returns an order and its confirmation status message for its customer (CON-6). */
export async function orderForCustomer(
  customerId: string,
  orderNumber: string,
  returnedSessionId: string | null,
): Promise<OrderOutcome> {
  const row = await database().order.findUnique({
    where: { number: orderNumber },
    include: {
      lines: {
        orderBy: { position: "asc" },
        select: { name: true, quantity: true, price: true },
      },
    },
  });
  if (row === null || row.customerId !== customerId) {
    return { ok: false, refusal: "order-not-found" };
  }

  const status = toOrderStatus(row.status);
  const returnedSessionIdMatches =
    returnedSessionId !== null && row.paymentPageReference !== null && returnedSessionId === row.paymentPageReference;

  let pageState: "open" | "complete" | "expired" | "stripe-unavailable" | null = null;
  if (status === "pending" && returnedSessionIdMatches && row.paymentPageReference !== null) {
    const stateOutcome = await readPaymentPageState(row.paymentPageReference);
    if (stateOutcome.ok) {
      pageState = stateOutcome.state;
    } else {
      console.error("Failed to read payment page state:", stateOutcome.detail);
      pageState = "stripe-unavailable";
    }
  }

  return {
    ok: true,
    order: {
      number: row.number,
      status,
      statusMessage: statusMessage(status, returnedSessionIdMatches, pageState),
      lines: row.lines,
      total: row.total,
      shippingAddress: {
        postcode: row.shipPostcode,
        prefecture: row.shipPrefecture,
        city: row.shipCity,
        street: row.shipStreet,
        building: row.shipBuilding,
      },
      startedAt: row.startedAt,
    },
  };
}
