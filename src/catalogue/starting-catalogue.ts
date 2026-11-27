import type { DatabaseClient } from "@/environment";

export interface StartingCategory {
  id: string;
  name: string;
}

export interface StartingProduct {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  pictures: string[];
  addedAt: Date;
}

/** Replaces every category and product with the starting ones, all on sale, inside Demo's reset (CON-18). */
export async function replaceWithStartingCatalogue(
  transaction: DatabaseClient,
  categories: StartingCategory[],
  products: StartingProduct[],
): Promise<void> {
  // Products first, since each refers to its category.
  await transaction.product.deleteMany();
  await transaction.category.deleteMany();
  await transaction.category.createMany({ data: categories });
  await transaction.product.createMany({ data: products.map((product) => ({ ...product, onSale: true })) });
}
