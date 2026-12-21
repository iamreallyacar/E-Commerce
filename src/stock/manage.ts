import crypto from "node:crypto";
import { database, now, type DatabaseClient } from "@/environment";

export type LedgerEntryKind = "seed" | "sale" | "refund_restock" | "staff_adjustment";

export interface LedgerEntry {
  id: string;
  variantId: string;
  change: number;
  balanceAfter: number;
  kind: LedgerEntryKind;
  orderId: string | null;
  reason: string | null;
  createdAt: Date;
}

export type SetStockOutcome =
  | { ok: true }
  | { ok: false; refusal: "invalid-stock" }
  | { ok: false; refusal: "variant-not-found" }
  | { ok: false; refusal: "below-held"; heldCount: number }
  | { ok: false; refusal: "reason-required" };

export async function createVariantStock(
  transaction: DatabaseClient,
  variantId: string,
  units: number,
  options?: { kind?: "seed" | "staff_adjustment"; reason?: string },
): Promise<void> {
  if (!Number.isInteger(units) || units < 0) {
    throw new Error(`Invalid stock units for ${variantId}: ${String(units)}`);
  }
  await transaction.stock.create({
    data: { variantId, units },
  });
  await transaction.inventoryLedgerEntry.create({
    data: {
      id: crypto.randomUUID(),
      variantId,
      change: units,
      balanceAfter: units,
      kind: options?.kind ?? "staff_adjustment",
      orderId: null,
      reason: options?.reason ?? "Initial stock",
      createdAt: now(),
    },
  });
}

const MAX_INT4 = 2_147_483_647;

export async function setVariantStock(
  transaction: DatabaseClient,
  variantId: string,
  units: number,
  reason?: string,
): Promise<SetStockOutcome> {
  if (!Number.isInteger(units) || units < 0 || units > MAX_INT4) {
    return { ok: false, refusal: "invalid-stock" };
  }

  const rows = await transaction.$queryRaw<{ variant_id: string; units: number }[]>`
    SELECT variant_id, units
    FROM stock
    WHERE variant_id = ${variantId}
    FOR UPDATE
  `;
  const currentRow = rows[0];
  if (currentRow === undefined) {
    return { ok: false, refusal: "variant-not-found" };
  }

  const currentUnits = currentRow.units;
  const delta = units - currentUnits;
  if (delta === 0) {
    return { ok: true };
  }

  const trimmedReason = reason?.trim() ?? "";
  if (trimmedReason.length === 0) {
    return { ok: false, refusal: "reason-required" };
  }

  const holdAggregate = await transaction.hold.aggregate({
    where: { variantId },
    _sum: { units: true },
  });
  const heldCount = holdAggregate._sum.units ?? 0;
  if (units < heldCount) {
    return { ok: false, refusal: "below-held", heldCount };
  }

  await transaction.stock.update({
    where: { variantId },
    data: { units },
  });
  await transaction.inventoryLedgerEntry.create({
    data: {
      id: crypto.randomUUID(),
      variantId,
      change: delta,
      balanceAfter: units,
      kind: "staff_adjustment",
      orderId: null,
      reason: trimmedReason,
      createdAt: now(),
    },
  });
  return { ok: true };
}

export async function ledgerForVariant(variantId: string, db: DatabaseClient = database()): Promise<LedgerEntry[]> {
  const rows = await db.inventoryLedgerEntry.findMany({
    where: { variantId },
    orderBy: [{ seq: "desc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    variantId: row.variantId,
    change: row.change,
    balanceAfter: row.balanceAfter,
    kind: row.kind as LedgerEntryKind,
    orderId: row.orderId,
    reason: row.reason,
    createdAt: row.createdAt,
  }));
}

export async function lowStockCounts(threshold = 5): Promise<Map<string, number>> {
  const rows = await database().stock.findMany({
    where: { units: { lte: threshold } },
    select: { variantId: true, units: true },
  });
  return new Map(rows.map((row) => [row.variantId, row.units]));
}

export async function stockAndHeldForVariants(
  variantIds: string[],
): Promise<Map<string, { inStock: number; held: number }>> {
  const result = new Map<string, { inStock: number; held: number }>();
  if (variantIds.length === 0) {
    return result;
  }

  const db = database();
  const [stocks, holds] = await Promise.all([
    db.stock.findMany({
      where: { variantId: { in: variantIds } },
      select: { variantId: true, units: true },
    }),
    db.hold.groupBy({
      by: ["variantId"],
      where: { variantId: { in: variantIds } },
      _sum: { units: true },
    }),
  ]);

  const heldMap = new Map(holds.map((h) => [h.variantId, h._sum.units ?? 0]));
  for (const row of stocks) {
    result.set(row.variantId, {
      inStock: row.units,
      held: heldMap.get(row.variantId) ?? 0,
    });
  }
  return result;
}
