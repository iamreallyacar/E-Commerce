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
  hasSpin: boolean;
  weatherTags: string[];
  tempRatingC: number | null;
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

function escapeLikePattern(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

async function searchProductScores(search: string): Promise<Map<string, number>> {
  const db = database();
  const likePattern = `%${escapeLikePattern(search)}%`;
  const rows = await db.$queryRaw<Array<{ id: string; relevance: number }>>`
    WITH search_docs AS (
      SELECT
        p.id,
        p.name,
        p.description,
        c.name AS category_name,
        COALESCE(string_agg(v.sku, ' '), '') AS variant_skus,
        COALESCE(string_agg(v.label, ' '), '') AS variant_labels
      FROM product p
      JOIN category c ON c.id = p.category_id
      JOIN product_variant v ON v.product_id = p.id AND v.on_sale = true
      WHERE p.on_sale = true
      GROUP BY p.id, p.name, p.description, c.name
    ),
    scored AS (
      SELECT
        id,
        (
          ts_rank_cd(
            setweight(to_tsvector('english', name), 'A') ||
            setweight(to_tsvector('english', variant_skus), 'A') ||
            setweight(to_tsvector('english', variant_labels), 'B') ||
            setweight(to_tsvector('english', category_name), 'B') ||
            setweight(to_tsvector('english', description), 'C'),
            plainto_tsquery('english', ${search})
          ) * 4.0
          + CASE WHEN name ILIKE ${likePattern} ESCAPE '\' THEN 3.0 ELSE 0.0 END
          + CASE WHEN variant_skus ILIKE ${likePattern} ESCAPE '\' THEN 3.0 ELSE 0.0 END
          + CASE WHEN variant_labels ILIKE ${likePattern} ESCAPE '\' THEN 1.5 ELSE 0.0 END
          + CASE WHEN category_name ILIKE ${likePattern} ESCAPE '\' THEN 1.5 ELSE 0.0 END
          + CASE WHEN description ILIKE ${likePattern} ESCAPE '\' THEN 0.5 ELSE 0.0 END
          + word_similarity(${search}, name) * 2.0
          + word_similarity(${search}, variant_skus) * 2.0
          + word_similarity(${search}, variant_labels) * 1.0
          + word_similarity(${search}, category_name) * 1.0
          + word_similarity(${search}, description) * 0.3
        )::double precision AS relevance
      FROM search_docs
      WHERE
        (
          plainto_tsquery('english', ${search}) <> ''::tsquery
          AND (
            setweight(to_tsvector('english', name), 'A') ||
            setweight(to_tsvector('english', variant_skus), 'A') ||
            setweight(to_tsvector('english', variant_labels), 'B') ||
            setweight(to_tsvector('english', category_name), 'B') ||
            setweight(to_tsvector('english', description), 'C')
          ) @@ plainto_tsquery('english', ${search})
        )
        OR name ILIKE ${likePattern} ESCAPE '\'
        OR description ILIKE ${likePattern} ESCAPE '\'
        OR category_name ILIKE ${likePattern} ESCAPE '\'
        OR variant_skus ILIKE ${likePattern} ESCAPE '\'
        OR variant_labels ILIKE ${likePattern} ESCAPE '\'
        OR (
          length(${search}) >= 3
          AND (
            word_similarity(${search}, name) >= 0.5
            OR word_similarity(${search}, variant_skus) >= 0.5
            OR word_similarity(${search}, variant_labels) >= 0.5
            OR word_similarity(${search}, category_name) >= 0.5
            OR word_similarity(${search}, description) >= 0.55
          )
        )
    )
    SELECT id, relevance
    FROM scored
    ORDER BY relevance DESC, id ASC
  `;
  return new Map(rows.map((row) => [row.id, row.relevance]));
}

function whereFor(query: Partial<ProductListQuery>, matchingIds: string[] | null): Prisma.ProductWhereInput {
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
  if (matchingIds !== null) {
    where.id = { in: matchingIds };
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

function sortProducts<T extends { id: string; addedAt: Date; minPrice: number; relevance: number }>(
  items: T[],
  sort: ProductSort,
  hasSearch: boolean,
): T[] {
  const copy = [...items];
  if (sort === "price-asc") {
    copy.sort((a, b) => a.minPrice - b.minPrice || b.relevance - a.relevance || a.id.localeCompare(b.id));
  } else if (sort === "price-desc") {
    copy.sort((a, b) => b.minPrice - a.minPrice || b.relevance - a.relevance || a.id.localeCompare(b.id));
  } else if (hasSearch) {
    copy.sort((a, b) => b.relevance - a.relevance || b.addedAt.getTime() - a.addedAt.getTime() || a.id.localeCompare(b.id));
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
  const search = query.search?.trim() ?? "";
  const sort = query.sort ?? "newest";

  let scoreMap: Map<string, number> | null = null;
  if (search.length > 0) {
    scoreMap = await searchProductScores(search);
    if (scoreMap.size === 0) {
      return {
        products: [],
        totalProducts: 0,
        page: 1,
        totalPages: 1,
        pageSize: PAGE_SIZE,
      };
    }
  }

  const where = whereFor(query, scoreMap === null ? null : [...scoreMap.keys()]);

  const matching = await db.product.findMany({
    where,
    select: {
      id: true,
      name: true,
      pictures: true,
      spinFrames: true,
      weatherTags: true,
      tempRatingC: true,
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
      const minPriceFilter = query.minPrice ?? null;
      const maxPriceFilter = query.maxPrice ?? null;
      const priceFilteredVariants =
        minPriceFilter !== null || maxPriceFilter !== null
          ? p.variants.filter((v) => {
              if (minPriceFilter !== null && v.price < minPriceFilter) return false;
              if (maxPriceFilter !== null && v.price > maxPriceFilter) return false;
              return true;
            })
          : p.variants;
      const pricingVariants = priceFilteredVariants.length > 0 ? priceFilteredVariants : p.variants;
      const { minPrice, hasMultiplePrices } = summarizePrices(pricingVariants);
      return { ...p, minPrice, hasMultiplePrices, relevance: scoreMap?.get(p.id) ?? 0 };
    });

  const sorted = sortProducts(enriched, sort, search.length > 0);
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
      hasSpin: product.spinFrames.length > 0,
      weatherTags: product.weatherTags,
      tempRatingC: product.tempRatingC,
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
      spinFrames: true,
      weatherTags: true,
      tempRatingC: true,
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
      hasSpin: product.spinFrames.length > 0,
      weatherTags: product.weatherTags,
      tempRatingC: product.tempRatingC,
      available: product.variants.reduce((sum, v) => sum + numbersFor(numbers, v.id).available, 0),
      variantCount: product.variants.length,
    };
  });
}
