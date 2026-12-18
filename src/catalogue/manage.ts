import { randomUUID } from "node:crypto";
import { database, inTransaction, now } from "@/environment";
import { createProductStock, lowStockCounts, setProductStock, stockAndHeldForProducts } from "@/stock";

export const MIN_PRODUCT_PRICE = 50;
const MAX_INT4 = 2_147_483_647;
const MANAGE_TIME_LIMIT_MS = 10_000;

export interface StaffProductRow {
  id: string;
  name: string;
  categoryName: string;
  price: number;
  onSale: boolean;
  inStock: number;
  held: number;
}

export interface StaffProductDetail {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  price: number;
  pictures: string[];
  onSale: boolean;
  inStock: number;
  held: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  categoryName: string;
  inStock: number;
}

export interface ProductInput {
  name: string;
  description: string;
  categoryId: string;
  price: number;
  stock: number;
  pictures: string[];
  onSale: boolean;
}

export type ProductFieldError =
  | "name"
  | "description"
  | "categoryId"
  | "price"
  | "stock"
  | "pictures";

export type SaveProductOutcome =
  | { ok: true; productId: string }
  | { ok: false; refusal: "product-not-found" }
  | { ok: false; refusal: "validation"; errors: Partial<Record<ProductFieldError, string>> }
  | { ok: false; refusal: "below-held"; heldCount: number };

export interface StaffCategoryRow {
  id: string;
  name: string;
  productCount: number;
}

export type CategoryMutationOutcome =
  | { ok: true; categoryId: string }
  | { ok: false; refusal: "name-missing" | "name-in-use" | "category-not-found" | "has-products" };

function isValidPictureUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function validateProductInput(input: ProductInput): Partial<Record<ProductFieldError, string>> {
  const errors: Partial<Record<ProductFieldError, string>> = {};
  if (input.name.trim().length === 0) {
    errors.name = "Enter a product name.";
  }
  if (input.description.trim().length === 0) {
    errors.description = "Enter a product description.";
  }
  if (input.categoryId.trim().length === 0) {
    errors.categoryId = "Choose a category.";
  }
  if (!Number.isInteger(input.price) || input.price < MIN_PRODUCT_PRICE || input.price > MAX_INT4) {
    errors.price = `Price must be a whole yen amount between ¥${String(MIN_PRODUCT_PRICE)} and ¥${MAX_INT4.toLocaleString("en-US")}.`;
  }
  if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > MAX_INT4) {
    errors.stock = `Stock must be a whole number between 0 and ${MAX_INT4.toLocaleString("en-US")}.`;
  }
  for (const url of input.pictures) {
    if (!isValidPictureUrl(url)) {
      errors.pictures = "Each picture must be a valid http or https web address.";
      break;
    }
  }
  return errors;
}

export async function listAllProductsForStaff(): Promise<StaffProductRow[]> {
  const products = await database().product.findMany({
    orderBy: [{ addedAt: "desc" }, { id: "asc" }],
    include: { category: { select: { name: true } } },
  });
  const stockMap = await stockAndHeldForProducts(products.map((p) => p.id));
  return products.map((product) => {
    const counts = stockMap.get(product.id) ?? { inStock: 0, held: 0 };
    return {
      id: product.id,
      name: product.name,
      categoryName: product.category.name,
      price: product.price,
      onSale: product.onSale,
      inStock: counts.inStock,
      held: counts.held,
    };
  });
}

export async function productForStaffEdit(productId: string): Promise<StaffProductDetail | null> {
  const product = await database().product.findUnique({
    where: { id: productId },
  });
  if (product === null) {
    return null;
  }
  const stockMap = await stockAndHeldForProducts([product.id]);
  const counts = stockMap.get(product.id) ?? { inStock: 0, held: 0 };
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    price: product.price,
    pictures: product.pictures,
    onSale: product.onSale,
    inStock: counts.inStock,
    held: counts.held,
  };
}

export async function lowStockProductsForStaff(threshold = 5): Promise<LowStockProduct[]> {
  const lowMap = await lowStockCounts(threshold);
  const lowIds = [...lowMap.keys()];
  if (lowIds.length === 0) {
    return [];
  }
  const products = await database().product.findMany({
    where: { id: { in: lowIds }, onSale: true },
    include: { category: { select: { name: true } } },
  });
  return products
    .map((product) => ({
      id: product.id,
      name: product.name,
      categoryName: product.category.name,
      inStock: lowMap.get(product.id) ?? 0,
    }))
    .sort((a, b) => a.inStock - b.inStock || a.name.localeCompare(b.name));
}

export async function createProduct(input: ProductInput): Promise<SaveProductOutcome> {
  const errors = validateProductInput(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, refusal: "validation", errors };
  }

  return inTransaction(
    async (transaction) => {
      const category = await transaction.category.findUnique({
        where: { id: input.categoryId },
        select: { id: true },
      });
      if (category === null) {
        return { ok: false, refusal: "validation", errors: { categoryId: "Choose an existing category." } };
      }

      const productId = randomUUID();
      await transaction.product.create({
        data: {
          id: productId,
          categoryId: input.categoryId,
          name: input.name.trim(),
          description: input.description.trim(),
          price: input.price,
          pictures: input.pictures,
          onSale: input.onSale,
          addedAt: now(),
        },
      });
      await createProductStock(transaction, productId, input.stock);
      return { ok: true, productId };
    },
    { timeLimitMs: MANAGE_TIME_LIMIT_MS },
  );
}

class RollbackStockError extends Error {
  constructor(readonly heldCount: number) {
    super("Stock below held count");
  }
}

export async function updateProduct(productId: string, input: ProductInput): Promise<SaveProductOutcome> {
  const errors = validateProductInput(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, refusal: "validation", errors };
  }

  try {
    return await inTransaction(
      async (transaction) => {
        const existing = await transaction.product.findUnique({
          where: { id: productId },
          select: { id: true },
        });
        if (existing === null) {
          return { ok: false, refusal: "product-not-found" };
        }

        const category = await transaction.category.findUnique({
          where: { id: input.categoryId },
          select: { id: true },
        });
        if (category === null) {
          return { ok: false, refusal: "validation", errors: { categoryId: "Choose an existing category." } };
        }

        const stockOutcome = await setProductStock(transaction, productId, input.stock);
        if (!stockOutcome.ok) {
          if (stockOutcome.refusal === "below-held") {
            throw new RollbackStockError(stockOutcome.heldCount);
          }
          return { ok: false, refusal: "validation", errors: { stock: "Stock must be a whole number of 0 or more." } };
        }

        await transaction.product.update({
          where: { id: productId },
          data: {
            categoryId: input.categoryId,
            name: input.name.trim(),
            description: input.description.trim(),
            price: input.price,
            pictures: input.pictures,
            onSale: input.onSale,
          },
        });
        return { ok: true, productId };
      },
      { timeLimitMs: MANAGE_TIME_LIMIT_MS },
    );
  } catch (error) {
    if (error instanceof RollbackStockError) {
      return { ok: false, refusal: "below-held", heldCount: error.heldCount };
    }
    throw error;
  }
}

export async function setProductOnSale(
  productId: string,
  onSale: boolean,
): Promise<{ ok: true } | { ok: false; refusal: "product-not-found" }> {
  const existing = await database().product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (existing === null) {
    return { ok: false, refusal: "product-not-found" };
  }
  await database().product.update({
    where: { id: productId },
    data: { onSale },
  });
  return { ok: true };
}

export async function listCategoriesForStaff(): Promise<StaffCategoryRow[]> {
  const categories = await database().category.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    productCount: category._count.products,
  }));
}

export async function createCategory(rawName: string): Promise<CategoryMutationOutcome> {
  const name = rawName.trim();
  if (name.length === 0) {
    return { ok: false, refusal: "name-missing" };
  }

  return inTransaction(
    async (transaction) => {
      const duplicate = await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM category WHERE LOWER(name) = LOWER(${name}) LIMIT 1
      `;
      if (duplicate.length > 0) {
        return { ok: false, refusal: "name-in-use" };
      }

      const categoryId = randomUUID();
      await transaction.category.create({
        data: { id: categoryId, name },
      });
      return { ok: true, categoryId };
    },
    { timeLimitMs: MANAGE_TIME_LIMIT_MS },
  );
}

export async function renameCategory(categoryId: string, rawName: string): Promise<CategoryMutationOutcome> {
  const name = rawName.trim();
  if (name.length === 0) {
    return { ok: false, refusal: "name-missing" };
  }

  return inTransaction(
    async (transaction) => {
      const existing = await transaction.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });
      if (existing === null) {
        return { ok: false, refusal: "category-not-found" };
      }

      const duplicate = await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM category WHERE LOWER(name) = LOWER(${name}) AND id <> ${categoryId} LIMIT 1
      `;
      if (duplicate.length > 0) {
        return { ok: false, refusal: "name-in-use" };
      }

      await transaction.category.update({
        where: { id: categoryId },
        data: { name },
      });
      return { ok: true, categoryId };
    },
    { timeLimitMs: MANAGE_TIME_LIMIT_MS },
  );
}

export async function deleteCategory(categoryId: string): Promise<CategoryMutationOutcome> {
  return inTransaction(
    async (transaction) => {
      const existing = await transaction.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });
      if (existing === null) {
        return { ok: false, refusal: "category-not-found" };
      }

      const productCount = await transaction.product.count({
        where: { categoryId },
      });
      if (productCount > 0) {
        return { ok: false, refusal: "has-products" };
      }

      await transaction.category.delete({ where: { id: categoryId } });
      return { ok: true, categoryId };
    },
    { timeLimitMs: MANAGE_TIME_LIMIT_MS },
  );
}
