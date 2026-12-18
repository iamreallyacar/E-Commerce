import type { DatabaseClient } from "@/environment";
import { availableToCustomer } from "./availability";

export interface UnitsToHold {
  productId: string;
  units: number;
}

export type HoldOutcome = { ok: true } | { ok: false; refusal: "not-enough-available"; productId: string };

export async function holdUnits(
  transaction: DatabaseClient,
  orderId: string,
  customerId: string,
  units: UnitsToHold[],
): Promise<HoldOutcome> {
  if (units.length === 0) {
    return { ok: true };
  }

  const seen = new Set<string>();
  for (const entry of units) {
    if (!Number.isInteger(entry.units) || entry.units < 1) {
      throw new Error(`Invalid hold units for ${entry.productId}: ${String(entry.units)}`);
    }
    if (seen.has(entry.productId)) {
      throw new Error(`Duplicate product in holdUnits: ${entry.productId}`);
    }
    seen.add(entry.productId);
  }

  const productIds = units.map((entry) => entry.productId);
  const availableMap = await availableToCustomer(transaction, productIds, customerId, { lock: true });

  for (const entry of units) {
    const available = availableMap.get(entry.productId);
    if (available === undefined) {
      throw new Error(`Missing available count for ${entry.productId}`);
    }
    if (entry.units > available) {
      return { ok: false, refusal: "not-enough-available", productId: entry.productId };
    }
  }

  await transaction.hold.createMany({
    data: units.map((entry) => ({
      orderId,
      productId: entry.productId,
      customerId,
      units: entry.units,
    })),
  });
  return { ok: true };
}

export async function sellHeldUnits(transaction: DatabaseClient, orderId: string): Promise<void> {
  const holds = await transaction.hold.findMany({
    where: { orderId },
    orderBy: { productId: "asc" },
    select: { productId: true, units: true },
  });
  if (holds.length === 0) {
    return;
  }

  const productIds = holds.map((hold) => hold.productId);
  await transaction.$queryRaw<{ product_id: string; units: number }[]>`
    SELECT product_id, units
    FROM stock
    WHERE product_id = ANY(${productIds}::text[])
    ORDER BY product_id ASC
    FOR UPDATE
  `;

  for (const hold of holds) {
    await transaction.stock.update({
      where: { productId: hold.productId },
      data: { units: { decrement: hold.units } },
    });
  }

  await transaction.hold.deleteMany({ where: { orderId } });
}

export async function releaseHeldUnits(transaction: DatabaseClient, orderId: string): Promise<void> {
  await transaction.hold.deleteMany({ where: { orderId } });
}
