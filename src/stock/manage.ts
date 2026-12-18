import { database, type DatabaseClient } from "@/environment";

export type SetStockOutcome =
  | { ok: true }
  | { ok: false; refusal: "invalid-stock" }
  | { ok: false; refusal: "product-not-found" }
  | { ok: false; refusal: "below-held"; heldCount: number };

export async function createProductStock(
  transaction: DatabaseClient,
  productId: string,
  units: number,
): Promise<void> {
  if (!Number.isInteger(units) || units < 0) {
    throw new Error(`Invalid stock units for ${productId}: ${String(units)}`);
  }
  await transaction.stock.create({
    data: { productId, units },
  });
}

const MAX_INT4 = 2_147_483_647;

export async function setProductStock(
  transaction: DatabaseClient,
  productId: string,
  units: number,
): Promise<SetStockOutcome> {
  if (!Number.isInteger(units) || units < 0 || units > MAX_INT4) {
    return { ok: false, refusal: "invalid-stock" };
  }

  const rows = await transaction.$queryRaw<{ product_id: string; units: number }[]>`
    SELECT product_id, units
    FROM stock
    WHERE product_id = ${productId}
    FOR UPDATE
  `;
  if (rows.length === 0) {
    return { ok: false, refusal: "product-not-found" };
  }

  const holdAggregate = await transaction.hold.aggregate({
    where: { productId },
    _sum: { units: true },
  });
  const heldCount = holdAggregate._sum.units ?? 0;
  if (units < heldCount) {
    return { ok: false, refusal: "below-held", heldCount };
  }

  await transaction.stock.update({
    where: { productId },
    data: { units },
  });
  return { ok: true };
}

export async function lowStockCounts(threshold = 5): Promise<Map<string, number>> {
  const rows = await database().stock.findMany({
    where: { units: { lte: threshold } },
    select: { productId: true, units: true },
  });
  return new Map(rows.map((row) => [row.productId, row.units]));
}

export async function stockAndHeldForProducts(
  productIds: string[],
): Promise<Map<string, { inStock: number; held: number }>> {
  const result = new Map<string, { inStock: number; held: number }>();
  if (productIds.length === 0) {
    return result;
  }

  const db = database();
  const [stocks, holds] = await Promise.all([
    db.stock.findMany({
      where: { productId: { in: productIds } },
      select: { productId: true, units: true },
    }),
    db.hold.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds } },
      _sum: { units: true },
    }),
  ]);

  const heldMap = new Map(holds.map((h) => [h.productId, h._sum.units ?? 0]));
  for (const row of stocks) {
    result.set(row.productId, {
      inStock: row.units,
      held: heldMap.get(row.productId) ?? 0,
    });
  }
  return result;
}
