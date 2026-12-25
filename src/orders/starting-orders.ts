import type { DatabaseClient } from "@/environment";

export type StartingOrder = never;

export async function replaceWithStartingOrders(
  transaction: DatabaseClient,
  orders: StartingOrder[],
): Promise<string[]> {
  const pending = await transaction.order.findMany({
    where: { status: "pending", paymentPageReference: { not: null } },
    select: { paymentPageReference: true },
  });
  const pendingReferences = pending
    .map((row) => row.paymentPageReference)
    .filter((ref): ref is string => ref !== null && ref.startsWith("cs_"));
  await transaction.stripeWebhookEvent.deleteMany();
  await transaction.order.deleteMany();
  if (orders.length > 0) {
    throw new Error("Starting orders are not yet supported");
  }
  return pendingReferences;
}
