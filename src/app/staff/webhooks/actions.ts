"use server";

import { revalidatePath } from "next/cache";
import { retryWebhookEvent } from "@/orders";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export async function retryWebhookEventAction(form: FormData): Promise<void> {
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return;
  }
  const eventId = form.get("eventId");
  if (typeof eventId !== "string" || eventId.length === 0) {
    return;
  }
  await retryWebhookEvent(eventId);
  revalidatePath("/staff/webhooks");
  revalidatePath("/staff/orders");
  revalidatePath("/staff");
}
