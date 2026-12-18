"use server";

import { revalidatePath } from "next/cache";
import { advanceOrderStatus } from "@/orders";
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
