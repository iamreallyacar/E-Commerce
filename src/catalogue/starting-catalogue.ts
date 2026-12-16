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

export async function replaceWithStartingCatalogue(
  transaction: DatabaseClient,
  categories: StartingCategory[],
  products: StartingProduct[],
): Promise<void> {
  await transaction.product.deleteMany();
  await transaction.category.deleteMany();
  await transaction.category.createMany({ data: categories });
  await transaction.product.createMany({ data: products.map((product) => ({ ...product, onSale: true })) });
}
