import crypto from "node:crypto";
import { now, type DatabaseClient } from "@/environment";
import { availableToCustomer } from "./availability";

export interface UnitsToHold {
  variantId: string;
  units: number;
}

export type HoldOutcome = { ok: true } | { ok: false; refusal: "not-enough-available"; variantId: string };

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
      throw new Error(`Invalid hold units for ${entry.variantId}: ${String(entry.units)}`);
    }
    if (seen.has(entry.variantId)) {
      throw new Error(`Duplicate variant in holdUnits: ${entry.variantId}`);
    }
    seen.add(entry.variantId);
  }

  const variantIds = units.map((entry) => entry.variantId);
  const availableMap = await availableToCustomer(transaction, variantIds, customerId, { lock: true });

  for (const entry of units) {
    const available = availableMap.get(entry.variantId);
    if (available === undefined) {
      throw new Error(`Missing available count for ${entry.variantId}`);
    }
    if (entry.units > available) {
      return { ok: false, refusal: "not-enough-available", variantId: entry.variantId };
    }
  }

  await transaction.hold.createMany({
    data: units.map((entry) => ({
      orderId,
      variantId: entry.variantId,
      customerId,
      units: entry.units,
    })),
  });
  return { ok: true };
}

export async function sellHeldUnits(transaction: DatabaseClient, orderId: string): Promise<void> {
  const holds = await transaction.hold.findMany({
    where: { orderId },
    orderBy: { variantId: "asc" },
    select: { variantId: true, units: true },
  });
  if (holds.length === 0) {
    return;
  }

  const variantIds = holds.map((hold) => hold.variantId);
  const stockRows = await transaction.$queryRaw<{ variant_id: string; units: number }[]>`
    SELECT variant_id, units
    FROM stock
    WHERE variant_id = ANY(${variantIds}::text[])
    ORDER BY variant_id ASC
    FOR UPDATE
  `;
  const stockByVariant = new Map(stockRows.map((row) => [row.variant_id, row.units]));
  const timestamp = now();

  for (const hold of holds) {
    const current = stockByVariant.get(hold.variantId);
    if (current === undefined || current < hold.units) {
      throw new Error(`Insufficient stock for held variant ${hold.variantId}`);
    }
    const balanceAfter = current - hold.units;
    await transaction.stock.update({
      where: { variantId: hold.variantId },
      data: { units: balanceAfter },
    });
    await transaction.inventoryLedgerEntry.create({
      data: {
        id: crypto.randomUUID(),
        variantId: hold.variantId,
        change: -hold.units,
        balanceAfter,
        kind: "sale",
        orderId,
        reason: null,
        createdAt: timestamp,
      },
    });
  }

  await transaction.hold.deleteMany({ where: { orderId } });
}

export async function refundRestockUnits(
  transaction: DatabaseClient,
  orderId: string,
  units: UnitsToHold[],
): Promise<void> {
  if (units.length === 0) {
    return;
  }

  const variantIds = [...new Set(units.map((u) => u.variantId))].sort();
  const stockRows = await transaction.$queryRaw<{ variant_id: string; units: number }[]>`
    SELECT variant_id, units
    FROM stock
    WHERE variant_id = ANY(${variantIds}::text[])
    ORDER BY variant_id ASC
    FOR UPDATE
  `;
  const stockByVariant = new Map(stockRows.map((row) => [row.variant_id, row.units]));
  const timestamp = now();

  for (const entry of units) {
    if (!Number.isInteger(entry.units) || entry.units < 1) {
      throw new Error(`Invalid restock units for ${entry.variantId}: ${String(entry.units)}`);
    }
    const current = stockByVariant.get(entry.variantId);
    if (current === undefined) {
      continue;
    }
    const balanceAfter = current + entry.units;
    stockByVariant.set(entry.variantId, balanceAfter);
    await transaction.stock.update({
      where: { variantId: entry.variantId },
      data: { units: balanceAfter },
    });
    await transaction.inventoryLedgerEntry.create({
      data: {
        id: crypto.randomUUID(),
        variantId: entry.variantId,
        change: entry.units,
        balanceAfter,
        kind: "refund_restock",
        orderId,
        reason: null,
        createdAt: timestamp,
      },
    });
  }
}

export async function releaseHeldUnits(transaction: DatabaseClient, orderId: string): Promise<void> {
  await transaction.hold.deleteMany({ where: { orderId } });
}
