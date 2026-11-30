import type { DatabaseClient } from "@/environment";

export type CartProduct = { exists: true; name: string; price: number; onSale: boolean } | { exists: false };

/** Current name, price and on-sale state for every product id asked for (CON-8). */
export async function productsForCart(db: DatabaseClient, productIds: string[]): Promise<Map<string, CartProduct>> {
  const products = new Map<string, CartProduct>();
  if (productIds.length === 0) {
    return products;
  }
  const uniqueIds = [...new Set(productIds)];
  const rows = await db.product.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, name: true, price: true, onSale: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  for (const productId of uniqueIds) {
    const row = byId.get(productId);
    if (row === undefined) {
      products.set(productId, { exists: false });
    } else {
      products.set(productId, { exists: true, name: row.name, price: row.price, onSale: row.onSale });
    }
  }
  return products;
}
