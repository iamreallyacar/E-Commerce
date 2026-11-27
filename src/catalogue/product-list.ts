import { database } from "@/environment";
import { productNumbers } from "@/stock";
import { numbersFor } from "./product-numbers";

export interface ListedProduct {
  id: string;
  name: string;
  price: number;
  firstPicture: string | null;
  available: number;
}

/** Every product on sale, newest first, with the count available to the viewer (CON-4). */
export async function listProducts(viewerCustomerId: string | null): Promise<ListedProduct[]> {
  const db = database();
  const products = await db.product.findMany({
    where: { onSale: true },
    // The id keeps products added at the same moment in one order.
    orderBy: [{ addedAt: "desc" }, { id: "asc" }],
    select: { id: true, name: true, price: true, pictures: true },
  });
  const numbers = await productNumbers(
    db,
    products.map((product) => product.id),
    viewerCustomerId,
  );
  return products.map((product) => ({
    id: product.id,
    name: product.name,
    price: product.price,
    firstPicture: product.pictures[0] ?? null,
    available: numbersFor(numbers, product.id).available,
  }));
}
