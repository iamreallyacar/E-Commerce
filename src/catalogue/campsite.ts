import { database } from "@/environment";
import { variantNumbers } from "@/stock";
import { numbersFor } from "./product-numbers";

export interface CampsiteVariantOption {
  id: string;
  label: string;
  sku: string;
  price: number;
  available: number;
}

export interface CampsiteGearItem {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  modelUrl: string;
  thumbnailUrl: string | null;
  minPrice: number;
  weightGrams: number | null;
  packedVolumeMl: number | null;
  available: number;
  weatherTags: string[];
  tempRatingC: number | null;
  variants: CampsiteVariantOption[];
}

export async function listCampsiteGear(viewerCustomerId: string | null): Promise<CampsiteGearItem[]> {
  const db = database();
  const products = await db.product.findMany({
    where: {
      onSale: true,
      modelUrl: { not: null },
      variants: { some: { onSale: true } },
    },
    orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    include: {
      category: { select: { name: true } },
      variants: {
        where: { onSale: true },
        orderBy: [{ position: "asc" }, { id: "asc" }],
        select: { id: true, label: true, sku: true, price: true },
      },
    },
  });

  const allVariantIds = products.flatMap((p) => p.variants.map((v) => v.id));
  const numbers = await variantNumbers(db, allVariantIds, viewerCustomerId);

  return products
    .filter((product): product is typeof product & { modelUrl: string } => product.modelUrl !== null)
    .map((product) => {
      const variants: CampsiteVariantOption[] = product.variants.map((variant) => ({
        id: variant.id,
        label: variant.label,
        sku: variant.sku,
        price: variant.price,
        available: numbersFor(numbers, variant.id).available,
      }));
      const prices = variants.map((v) => v.price);
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      let available = 0;
      for (const variant of variants) {
        available += variant.available;
      }
      return {
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        modelUrl: product.modelUrl,
        thumbnailUrl: product.pictures[0] ?? null,
        minPrice,
        weightGrams: product.weightGrams,
        packedVolumeMl: product.packedVolumeMl,
        available,
        weatherTags: product.weatherTags,
        tempRatingC: product.tempRatingC,
        variants,
      };
    });
}
