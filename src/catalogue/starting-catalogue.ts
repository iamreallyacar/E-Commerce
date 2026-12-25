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
  pictures: string[];
  spinFrames?: string[];
  weatherTags?: string[];
  tempRatingC?: number | null;
  modelUrl?: string | null;
  weightGrams?: number | null;
  packedVolumeMl?: number | null;
  addedAt: Date;
}

export interface StartingVariant {
  id: string;
  productId: string;
  sku: string;
  label: string;
  price: number;
  onSale?: boolean;
  position: number;
}

export async function replaceWithStartingCatalogue(
  transaction: DatabaseClient,
  categories: StartingCategory[],
  products: StartingProduct[],
  variants: StartingVariant[],
): Promise<void> {
  await transaction.productVariant.deleteMany();
  await transaction.product.deleteMany();
  await transaction.category.deleteMany();
  await transaction.category.createMany({ data: categories });
  await transaction.product.createMany({
    data: products.map((product) => ({
      ...product,
      spinFrames: product.spinFrames ?? [],
      weatherTags: product.weatherTags ?? [],
      tempRatingC: product.tempRatingC ?? null,
      modelUrl: product.modelUrl ?? null,
      weightGrams: product.weightGrams ?? null,
      packedVolumeMl: product.packedVolumeMl ?? null,
      onSale: true,
    })),
  });
  await transaction.productVariant.createMany({
    data: variants.map((variant) => ({ ...variant, onSale: variant.onSale ?? true })),
  });
}
