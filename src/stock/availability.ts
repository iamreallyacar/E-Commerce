import type { DatabaseClient } from "@/environment";

export interface VariantNumbers {
  stock: number;
  held: number;
  available: number;
}

export function countAvailable(stock: number, holds: { customerId: string; units: number }[], customerId: string | null): number {
  const heldByOthers = holds
    .filter((hold) => customerId === null || hold.customerId !== customerId)
    .reduce((total, hold) => total + hold.units, 0);
  return Math.max(0, stock - heldByOthers);
}

export async function variantNumbers(
  db: DatabaseClient,
  variantIds: string[],
  viewerCustomerId: string | null,
): Promise<Map<string, VariantNumbers>> {
  const numbers = new Map<string, VariantNumbers>();
  if (variantIds.length === 0) {
    return numbers;
  }
  const uniqueIds = [...new Set(variantIds)];
  const stockRows = await db.stock.findMany({ where: { variantId: { in: uniqueIds } } });
  const holdRows = await db.hold.findMany({
    where: { variantId: { in: uniqueIds } },
    select: { variantId: true, customerId: true, units: true },
  });
  for (const variantId of uniqueIds) {
    const stock = stockRows.find((row) => row.variantId === variantId)?.units ?? 0;
    const holds = holdRows.filter((row) => row.variantId === variantId);
    numbers.set(variantId, {
      stock,
      held: holds.reduce((total, hold) => total + hold.units, 0),
      available: countAvailable(stock, holds, viewerCustomerId),
    });
  }
  return numbers;
}

export async function availableToCustomer(
  db: DatabaseClient,
  variantIds: string[],
  customerId: string | null,
  options: { lock: boolean },
): Promise<Map<string, number>> {
  const available = new Map<string, number>();
  if (variantIds.length === 0) {
    return available;
  }
  const uniqueIds = [...new Set(variantIds)];
  if (!options.lock) {
    const numbers = await variantNumbers(db, uniqueIds, customerId);
    for (const [variantId, entry] of numbers) {
      available.set(variantId, entry.available);
    }
    return available;
  }
  const stockRows = await db.$queryRaw<{ variant_id: string; units: number }[]>`
    SELECT variant_id, units
    FROM stock
    WHERE variant_id = ANY(${uniqueIds}::text[])
    ORDER BY variant_id ASC
    FOR UPDATE
  `;
  const holdRows = await db.hold.findMany({
    where: { variantId: { in: uniqueIds } },
    select: { variantId: true, customerId: true, units: true },
  });
  for (const variantId of uniqueIds) {
    const stock = stockRows.find((row) => row.variant_id === variantId)?.units ?? 0;
    const holds = holdRows.filter((row) => row.variantId === variantId);
    available.set(variantId, countAvailable(stock, holds, customerId));
  }
  return available;
}
