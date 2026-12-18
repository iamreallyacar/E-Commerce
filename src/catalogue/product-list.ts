import type { Prisma } from "@/generated/prisma/client";
import { database } from "@/environment";
import { productNumbers } from "@/stock";
import { numbersFor } from "./product-numbers";
import { PAGE_SIZE, type ProductListQuery, type ProductSort } from "./query";

export interface ListedProduct {
  id: string;
  name: string;
  price: number;
  firstPicture: string | null;
  available: number;
}

export interface ProductListPage {
  products: ListedProduct[];
  totalProducts: number;
  page: number;
  totalPages: number;
  pageSize: number;
}

function orderByFor(sort: ProductSort): Prisma.ProductOrderByWithRelationInput[] {
  if (sort === "price-asc") {
    return [{ price: "asc" }, { id: "asc" }];
  }
  if (sort === "price-desc") {
    return [{ price: "desc" }, { id: "asc" }];
  }
  return [{ addedAt: "desc" }, { id: "asc" }];
}

function whereFor(query: Partial<ProductListQuery>): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { onSale: true };
  const search = query.search?.trim();
  if (search) {
    where.name = { contains: search, mode: "insensitive" };
  }
  const categoryId = query.categoryId?.trim();
  if (categoryId) {
    where.categoryId = categoryId;
  }
  if (query.minPrice !== null && query.minPrice !== undefined) {
    where.price = { ...(typeof where.price === "object" ? where.price : {}), gte: query.minPrice };
  }
  if (query.maxPrice !== null && query.maxPrice !== undefined) {
    where.price = { ...(typeof where.price === "object" ? where.price : {}), lte: query.maxPrice };
  }
  return where;
}

export async function browseProducts(
  query: Partial<ProductListQuery>,
  viewerCustomerId: string | null,
): Promise<ProductListPage> {
  const db = database();
  const where = whereFor(query);
  const sort = query.sort ?? "newest";
  const totalProducts = await db.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  const requestedPage = query.page ?? 1;
  const page = Math.min(Math.max(1, requestedPage), totalPages);

  const products = await db.product.findMany({
    where,
    orderBy: orderByFor(sort),
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: { id: true, name: true, price: true, pictures: true },
  });
  const numbers = await productNumbers(
    db,
    products.map((product) => product.id),
    viewerCustomerId,
  );
  return {
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      firstPicture: product.pictures[0] ?? null,
      available: numbersFor(numbers, product.id).available,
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
    where: { onSale: true },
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
