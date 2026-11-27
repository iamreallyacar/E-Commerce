import { database } from "@/environment";
import { productNumbers } from "@/stock";
import { numbersFor } from "./product-numbers";

export interface ShownProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  pictures: string[];
  available: number;
}

export type ProductPageOutcome =
  | { ok: true; product: ShownProduct }
  | { ok: false; refusal: "product-not-found" | "product-off-sale" };

/** One product for its page, refused when it doesn't exist or is off sale (CON-4, SYS-13). */
export async function productForPage(productId: string, viewerCustomerId: string | null): Promise<ProductPageOutcome> {
  const db = database();
  const product = await db.product.findUnique({ where: { id: productId } });
  if (product === null) {
    return { ok: false, refusal: "product-not-found" };
  }
  if (!product.onSale) {
    return { ok: false, refusal: "product-off-sale" };
  }
  const numbers = await productNumbers(db, [product.id], viewerCustomerId);
  return {
    ok: true,
    product: {
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      pictures: product.pictures,
      available: numbersFor(numbers, product.id).available,
    },
  };
}
