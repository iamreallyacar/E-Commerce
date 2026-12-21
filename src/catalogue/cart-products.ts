import type { DatabaseClient } from "@/environment";

export type CartVariant =
  | {
      exists: true;
      productId: string;
      variantId: string;
      productName: string;
      variantLabel: string;
      sku: string;
      price: number;
      onSale: boolean;
    }
  | { exists: false };

export async function variantsForCart(db: DatabaseClient, variantIds: string[]): Promise<Map<string, CartVariant>> {
  const variants = new Map<string, CartVariant>();
  if (variantIds.length === 0) {
    return variants;
  }
  const uniqueIds = [...new Set(variantIds)];
  const rows = await db.productVariant.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      productId: true,
      sku: true,
      label: true,
      price: true,
      onSale: true,
      product: { select: { name: true, onSale: true } },
    },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  for (const variantId of uniqueIds) {
    const row = byId.get(variantId);
    if (row === undefined) {
      variants.set(variantId, { exists: false });
    } else {
      variants.set(variantId, {
        exists: true,
        productId: row.productId,
        variantId: row.id,
        productName: row.product.name,
        variantLabel: row.label,
        sku: row.sku,
        price: row.price,
        onSale: row.onSale && row.product.onSale,
      });
    }
  }
  return variants;
}
