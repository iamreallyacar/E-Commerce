import type { OrderStatus } from "./types";

/** Chooses the confirmation status message for an order (SYS-29, SYS-45). */
export function statusMessage(
  status: OrderStatus,
  returnedSessionIdMatches: boolean,
  pageState: "open" | "complete" | "expired" | "stripe-unavailable" | null,
): string {
  switch (status) {
    case "paid":
      return "Paid";
    case "shipped":
      return "Shipped";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "This order was cancelled because it wasn't paid in time.";
    case "pending":
      if (returnedSessionIdMatches && (pageState === "complete" || pageState === "stripe-unavailable")) {
        return "Your payment is being confirmed.";
      }
      return "This order hasn't been paid yet.";
  }
}
