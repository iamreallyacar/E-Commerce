"use server";

import { revalidatePath } from "next/cache";
import { retryOutboxEmail } from "@/email";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export async function retryOutboxEmailAction(formData: FormData): Promise<void> {
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return;
  }
  const rawEmailId = formData.get("emailId");
  const rawOrderNumber = formData.get("orderNumber");
  const emailId = typeof rawEmailId === "string" ? rawEmailId.trim() : "";
  const orderNumber = typeof rawOrderNumber === "string" ? rawOrderNumber.trim() : "";
  if (emailId.length === 0) {
    return;
  }
  await retryOutboxEmail(emailId);
  revalidatePath("/staff/emails");
  if (orderNumber.length > 0) {
    revalidatePath(`/staff/orders/${orderNumber}`);
  }
}
