import type { DatabaseClient } from "@/environment";

export type StartingOrder = never;

export async function replaceWithStartingOrders(
  transaction: DatabaseClient,
  orders: StartingOrder[],
): Promise<void> {
  await transaction.stripeWebhookEvent.deleteMany();
  await transaction.order.deleteMany();
  if (orders.length > 0) {
    throw new Error("Starting orders are not yet supported");
  }
}
