import { database } from "@/environment";
import { variantNumbers } from "@/stock";
import { numbersFor } from "./product-numbers";

export interface ShownVariant {
  id: string;
  sku: string;
  label: string;
  price: number;
  available: number;
}

export interface ShownProduct {
  id: string;
  name: string;
  description: string;
  pictures: string[];
  spinFrames: string[];
  weatherTags: string[];
  tempRatingC: number | null;
  modelUrl: string | null;
  weightGrams: number | null;
  packedVolumeMl: number | null;
  variants: ShownVariant[];
}

export type ProductPageOutcome =
  | { ok: true; product: ShownProduct }
  | { ok: false; refusal: "product-not-found" | "product-off-sale" };

export async function productForPage(productId: string, viewerCustomerId: string | null): Promise<ProductPageOutcome> {
  const db = database();
  const product = await db.product.findUnique({
    where: { id: productId },
    include: {
      variants: {
        where: { onSale: true },
        orderBy: [{ position: "asc" }, { id: "asc" }],
      },
    },
  });
  if (product === null) {
    return { ok: false, refusal: "product-not-found" };
  }
  if (!product.onSale || product.variants.length === 0) {
    return { ok: false, refusal: "product-off-sale" };
  }
  const numbers = await variantNumbers(
    db,
    product.variants.map((v) => v.id),
    viewerCustomerId,
  );
  return {
    ok: true,
    product: {
      id: product.id,
      name: product.name,
      description: product.description,
      pictures: product.pictures,
      spinFrames: product.spinFrames,
      weatherTags: product.weatherTags,
      tempRatingC: product.tempRatingC,
      modelUrl: product.modelUrl,
      weightGrams: product.weightGrams,
      packedVolumeMl: product.packedVolumeMl,
      variants: product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        label: variant.label,
        price: variant.price,
        available: numbersFor(numbers, variant.id).available,
      })),
    },
  };
}
