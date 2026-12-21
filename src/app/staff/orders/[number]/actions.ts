"use server";

import { revalidatePath } from "next/cache";
import { advanceOrderStatus, cancelAndRefundOrder } from "@/orders";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export async function advanceOrderStatusAction(form: FormData): Promise<void> {
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return;
  }
  const orderNumber = form.get("orderNumber");
  const nextStatus = form.get("nextStatus");
  if (typeof orderNumber !== "string" || (nextStatus !== "shipped" && nextStatus !== "delivered")) {
    return;
  }
  await advanceOrderStatus(orderNumber, nextStatus);
  revalidatePath(`/staff/orders/${orderNumber}`);
  revalidatePath("/staff/orders");
  revalidatePath("/staff");
}

export interface StaffCancelOrderState {
  error: string | null;
}

export async function cancelStaffOrderAction(
  _previous: StaffCancelOrderState,
  form: FormData,
): Promise<StaffCancelOrderState> {
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return { error: "Staff access required." };
  }
  const orderNumber = form.get("orderNumber");
  if (typeof orderNumber !== "string" || orderNumber.length === 0) {
    return { error: "Missing order number." };
  }

  const outcome = await cancelAndRefundOrder({
    orderNumber,
    actor: { role: "staff" },
  });

  revalidatePath(`/staff/orders/${orderNumber}`);
  revalidatePath("/staff/orders");
  revalidatePath("/staff");
  revalidatePath(`/orders/${orderNumber}`);
  revalidatePath("/orders");

  if (!outcome.ok) {
    switch (outcome.refusal) {
      case "already-refunded":
        return { error: "This order has already been refunded." };
      case "refund-in-progress":
        return { error: "A refund is already in progress for this order." };
      case "not-cancellable":
        return { error: "Only paid orders can be cancelled and refunded." };
      case "stripe-unavailable":
      case "refund-failed":
        return { error: "Stripe refund failed. Please try again." };
      case "no-payment-intent":
        return { error: "This order has no recorded Stripe payment intent." };
      case "order-not-found":
        return { error: "Order not found." };
    }
  }

  return { error: null };
}
