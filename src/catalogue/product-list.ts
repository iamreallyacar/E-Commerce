import type { Prisma } from "@/generated/prisma/client";
import { database } from "@/environment";
import { variantNumbers } from "@/stock";
import { numbersFor } from "./product-numbers";
import { PAGE_SIZE, type ProductListQuery, type ProductSort } from "./query";

export interface ListedProduct {
  id: string;
  name: string;
  minPrice: number;
  hasMultiplePrices: boolean;
  firstPicture: string | null;
  available: number;
  variantCount: number;
}

export interface ProductListPage {
  products: ListedProduct[];
  totalProducts: number;
  page: number;
  totalPages: number;
  pageSize: number;
}

function whereFor(query: Partial<ProductListQuery>): Prisma.ProductWhereInput {
  const variantFilter: Prisma.ProductVariantWhereInput = { onSale: true };
  if (query.minPrice !== null && query.minPrice !== undefined) {
    variantFilter.price = { ...(typeof variantFilter.price === "object" ? variantFilter.price : {}), gte: query.minPrice };
  }
  if (query.maxPrice !== null && query.maxPrice !== undefined) {
    variantFilter.price = { ...(typeof variantFilter.price === "object" ? variantFilter.price : {}), lte: query.maxPrice };
  }

  const where: Prisma.ProductWhereInput = {
    onSale: true,
    variants: { some: variantFilter },
  };
  const search = query.search?.trim();
  if (search) {
    where.name = { contains: search, mode: "insensitive" };
  }
  const categoryId = query.categoryId?.trim();
  if (categoryId) {
    where.categoryId = categoryId;
  }
  return where;
}

function summarizePrices(variants: { price: number }[]): { minPrice: number; hasMultiplePrices: boolean } {
  const prices = variants.map((v) => v.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  return { minPrice, hasMultiplePrices: minPrice !== maxPrice };
}

function sortProducts<T extends { id: string; addedAt: Date; minPrice: number }>(items: T[], sort: ProductSort): T[] {
  const copy = [...items];
  if (sort === "price-asc") {
    copy.sort((a, b) => a.minPrice - b.minPrice || a.id.localeCompare(b.id));
  } else if (sort === "price-desc") {
    copy.sort((a, b) => b.minPrice - a.minPrice || a.id.localeCompare(b.id));
  } else {
    copy.sort((a, b) => b.addedAt.getTime() - a.addedAt.getTime() || a.id.localeCompare(b.id));
  }
  return copy;
}

export async function browseProducts(
  query: Partial<ProductListQuery>,
  viewerCustomerId: string | null,
): Promise<ProductListPage> {
  const db = database();
  const where = whereFor(query);
  const sort = query.sort ?? "newest";

  const matching = await db.product.findMany({
    where,
    select: {
      id: true,
      name: true,
      pictures: true,
      addedAt: true,
      variants: {
        where: { onSale: true },
        orderBy: [{ position: "asc" }, { id: "asc" }],
        select: { id: true, price: true },
      },
    },
  });

  const enriched = matching
    .filter((p) => p.variants.length > 0)
    .map((p) => {
      const { minPrice, hasMultiplePrices } = summarizePrices(p.variants);
      return { ...p, minPrice, hasMultiplePrices };
    });

  const sorted = sortProducts(enriched, sort);
  const totalProducts = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  const requestedPage = query.page ?? 1;
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const pageProducts = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const allVariantIds = pageProducts.flatMap((p) => p.variants.map((v) => v.id));
  const numbers = await variantNumbers(db, allVariantIds, viewerCustomerId);

  return {
    products: pageProducts.map((product) => ({
      id: product.id,
      name: product.name,
      minPrice: product.minPrice,
      hasMultiplePrices: product.hasMultiplePrices,
      firstPicture: product.pictures[0] ?? null,
      available: product.variants.reduce((sum, v) => sum + numbersFor(numbers, v.id).available, 0),
      variantCount: product.variants.length,
    })),
    totalProducts,
    page,
    totalPages,
    pageSize: PAGE_SIZE,
  };
}

export async function listProducts(viewerCustomerId: string | null): Promise<ListedProduct[]> {
  const db = database();
  const products = await db.product.findMany({
    where: { onSale: true, variants: { some: { onSale: true } } },
    orderBy: [{ addedAt: "desc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      pictures: true,
      variants: {
        where: { onSale: true },
        orderBy: [{ position: "asc" }, { id: "asc" }],
        select: { id: true, price: true },
      },
    },
  });
  const allVariantIds = products.flatMap((p) => p.variants.map((v) => v.id));
  const numbers = await variantNumbers(db, allVariantIds, viewerCustomerId);
  return products.map((product) => {
    const { minPrice, hasMultiplePrices } = summarizePrices(product.variants);
    return {
      id: product.id,
      name: product.name,
      minPrice,
      hasMultiplePrices,
      firstPicture: product.pictures[0] ?? null,
      available: product.variants.reduce((sum, v) => sum + numbersFor(numbers, v.id).available, 0),
      variantCount: product.variants.length,
    };
  });
}
