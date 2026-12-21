"use server";

import { revalidatePath } from "next/cache";
import { cancelAndRefundOrder } from "@/orders";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface CancelOrderFormState {
  error: string | null;
}

export async function cancelCustomerOrderAction(
  _previous: CancelOrderFormState,
  form: FormData,
): Promise<CancelOrderFormState> {
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "customer") {
    return { error: "Please log in as a customer to cancel this order." };
  }
  const orderNumber = form.get("orderNumber");
  if (typeof orderNumber !== "string" || orderNumber.length === 0) {
    return { error: "Missing order number." };
  }

  const outcome = await cancelAndRefundOrder({
    orderNumber,
    actor: { role: "customer", customerId: viewer.id },
  });

  revalidatePath(`/orders/${orderNumber}`);
  revalidatePath("/orders");
  revalidatePath(`/staff/orders/${orderNumber}`);
  revalidatePath("/staff/orders");
  revalidatePath("/staff");

  if (!outcome.ok) {
    switch (outcome.refusal) {
      case "already-refunded":
        return { error: "This order has already been refunded." };
      case "refund-in-progress":
        return { error: "A refund is already in progress for this order." };
      case "not-cancellable":
        return { error: "This order can no longer be cancelled." };
      case "stripe-unavailable":
      case "refund-failed":
        return { error: "We could not process the refund right now. Please try again." };
      case "no-payment-intent":
        return { error: "This order does not have a refundable payment record." };
      case "order-not-found":
        return { error: "Order not found." };
    }
  }

  return { error: null };
}
