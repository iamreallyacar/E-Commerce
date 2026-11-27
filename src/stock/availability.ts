import type { DatabaseClient } from "@/environment";

export interface ProductNumbers {
  stock: number;
  held: number;
  available: number;
}

/** The count available to a customer: stock less other customers' holds, never below 0 (SYS-25). */
export function countAvailable(stock: number, holds: { customerId: string; units: number }[], customerId: string | null): number {
  const heldByOthers = holds
    .filter((hold) => customerId === null || hold.customerId !== customerId)
    .reduce((total, hold) => total + hold.units, 0);
  return Math.max(0, stock - heldByOthers);
}

/** Each product's stock, held units and count available to the viewer, for every id asked for (CON-7). */
export async function productNumbers(
  db: DatabaseClient,
  productIds: string[],
  viewerCustomerId: string | null,
): Promise<Map<string, ProductNumbers>> {
  const numbers = new Map<string, ProductNumbers>();
  if (productIds.length === 0) {
    return numbers;
  }
  const stockRows = await db.stock.findMany({ where: { productId: { in: productIds } } });
  const holdRows = await db.hold.findMany({
    where: { productId: { in: productIds } },
    select: { productId: true, customerId: true, units: true },
  });
  for (const productId of productIds) {
    const stock = stockRows.find((row) => row.productId === productId)?.units ?? 0;
    const holds = holdRows.filter((row) => row.productId === productId);
    numbers.set(productId, {
      stock,
      held: holds.reduce((total, hold) => total + hold.units, 0),
      available: countAvailable(stock, holds, viewerCustomerId),
    });
  }
  return numbers;
}
