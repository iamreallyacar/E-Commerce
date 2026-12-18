export const PAGE_SIZE = 20;

export type ProductSort = "newest" | "price-asc" | "price-desc";

export interface ProductListQuery {
  search: string;
  categoryId: string;
  minPrice: number | null;
  maxPrice: number | null;
  sort: ProductSort;
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return "";
}

const MAX_PG_INT = 2_147_483_647;

function parseNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return Math.min(parsed, MAX_PG_INT);
}

function parsePage(raw: string): number {
  const parsed = parseNonNegativeInt(raw);
  return parsed !== null && parsed >= 1 ? parsed : 1;
}

function parseSort(raw: string): ProductSort {
  if (raw === "price-asc" || raw === "price-desc" || raw === "newest") {
    return raw;
  }
  return "newest";
}

export function parseProductListQuery(params: RawSearchParams): ProductListQuery {
  return {
    search: firstValue(params.q).trim(),
    categoryId: firstValue(params.category).trim(),
    minPrice: parseNonNegativeInt(firstValue(params.minPrice)),
    maxPrice: parseNonNegativeInt(firstValue(params.maxPrice)),
    sort: parseSort(firstValue(params.sort).trim()),
    page: parsePage(firstValue(params.page)),
  };
}

export function buildCatalogueHref(
  basePath: string,
  query: Partial<ProductListQuery>,
  options?: { includeCategory?: boolean },
): string {
  const includeCategory = options?.includeCategory ?? true;
  const searchParams = new URLSearchParams();
  if (query.search && query.search.trim().length > 0) {
    searchParams.set("q", query.search.trim());
  }
  if (includeCategory && query.categoryId && query.categoryId.trim().length > 0) {
    searchParams.set("category", query.categoryId.trim());
  }
  if (query.minPrice !== null && query.minPrice !== undefined) {
    searchParams.set("minPrice", String(query.minPrice));
  }
  if (query.maxPrice !== null && query.maxPrice !== undefined) {
    searchParams.set("maxPrice", String(query.maxPrice));
  }
  if (query.sort && query.sort !== "newest") {
    searchParams.set("sort", query.sort);
  }
  if (query.page !== undefined && query.page > 1) {
    searchParams.set("page", String(query.page));
  }
  const qs = searchParams.toString();
  return qs.length > 0 ? `${basePath}?${qs}` : basePath;
}
