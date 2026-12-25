import { randomUUID } from "node:crypto";
import { database, inTransaction, now } from "@/environment";
import { Prisma } from "@/generated/prisma/client";
import {
  createVariantStock,
  ledgerForVariant,
  lowStockCounts,
  setVariantStock,
  stockAndHeldForVariants,
  type LedgerEntry,
} from "@/stock";
import { MAX_TEMP_RATING_C, MIN_TEMP_RATING_C, normalizeWeatherTags } from "@/weather";

export const MIN_PRODUCT_PRICE = 50;
const MAX_INT4 = 2_147_483_647;
const MANAGE_TIME_LIMIT_MS = 10_000;

export interface StaffVariantRow {
  id: string;
  sku: string;
  label: string;
  price: number;
  onSale: boolean;
  position: number;
  inStock: number;
  held: number;
}

export interface StaffProductRow {
  id: string;
  name: string;
  categoryName: string;
  minPrice: number;
  hasMultiplePrices: boolean;
  onSale: boolean;
  variantCount: number;
  inStock: number;
  held: number;
}

export interface StaffProductDetail {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  pictures: string[];
  spinFrames: string[];
  weatherTags: string[];
  tempRatingC: number | null;
  modelUrl: string | null;
  weightGrams: number | null;
  packedVolumeMl: number | null;
  onSale: boolean;
  variants: StaffVariantRow[];
}

export interface LowStockVariant {
  variantId: string;
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  categoryName: string;
  inStock: number;
}

export interface CreateProductInput {
  name: string;
  description: string;
  categoryId: string;
  pictures: string[];
  spinFrames?: string[];
  weatherTags?: string[];
  tempRatingC?: number | null;
  modelUrl?: string | null;
  weightGrams?: number | null;
  packedVolumeMl?: number | null;
  onSale: boolean;
  sku: string;
  variantLabel: string;
  price: number;
  stock: number;
}

export interface UpdateProductInput {
  name: string;
  description: string;
  categoryId: string;
  pictures: string[];
  spinFrames?: string[];
  weatherTags?: string[];
  tempRatingC?: number | null;
  modelUrl?: string | null;
  weightGrams?: number | null;
  packedVolumeMl?: number | null;
  onSale: boolean;
}

export interface AddVariantInput {
  sku: string;
  label: string;
  price: number;
  stock: number;
  onSale: boolean;
}

export interface UpdateVariantInput {
  sku: string;
  label: string;
  price: number;
  onSale: boolean;
}

export type ProductFieldError =
  | "name"
  | "description"
  | "categoryId"
  | "pictures"
  | "spinFrames"
  | "weatherTags"
  | "tempRatingC"
  | "modelUrl"
  | "weightGrams"
  | "packedVolumeMl"
  | "sku"
  | "variantLabel"
  | "price"
  | "stock";

export type VariantFieldError = "sku" | "label" | "price" | "stock";

export type SaveProductOutcome =
  | { ok: true; productId: string; variantId?: string }
  | { ok: false; refusal: "product-not-found" }
  | { ok: false; refusal: "validation"; errors: Partial<Record<ProductFieldError, string>> };

export type SaveVariantOutcome =
  | { ok: true; variantId: string; productId: string }
  | { ok: false; refusal: "product-not-found" | "variant-not-found" }
  | { ok: false; refusal: "validation"; errors: Partial<Record<VariantFieldError, string>> };

export type AdjustStockOutcome =
  | { ok: true }
  | { ok: false; refusal: "variant-not-found" | "invalid-stock" | "reason-required" }
  | { ok: false; refusal: "below-held"; heldCount: number };

export interface StaffVariantLedger {
  variantId: string;
  productId: string;
  productName: string;
  sku: string;
  label: string;
  inStock: number;
  held: number;
  entries: LedgerEntry[];
}

export interface StaffCategoryRow {
  id: string;
  name: string;
  productCount: number;
}

export type CategoryMutationOutcome =
  | { ok: true; categoryId: string }
  | { ok: false; refusal: "name-missing" | "name-in-use" | "category-not-found" | "has-products" };

function isValidMediaUrl(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//") && !/\s/.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function validateProductFields(input: UpdateProductInput): Partial<Record<ProductFieldError, string>> {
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
  for (const url of input.pictures) {
    if (!isValidMediaUrl(url)) {
      errors.pictures = "Each picture must be a valid http, https, or site-relative (/...) web address.";
      break;
    }
  }
  for (const url of input.spinFrames ?? []) {
    if (!isValidMediaUrl(url)) {
      errors.spinFrames = "Each 360° spin frame must be a valid http, https, or site-relative (/...) web address.";
      break;
    }
  }
  if (input.weatherTags !== undefined) {
    const { invalid } = normalizeWeatherTags(input.weatherTags);
    if (invalid.length > 0) {
      errors.weatherTags = `Unknown weather tag(s): ${invalid.join(", ")}.`;
    }
  }
  if (input.tempRatingC !== undefined && input.tempRatingC !== null) {
    if (
      !Number.isInteger(input.tempRatingC) ||
      input.tempRatingC < MIN_TEMP_RATING_C ||
      input.tempRatingC > MAX_TEMP_RATING_C
    ) {
      errors.tempRatingC = `Comfort temperature rating must be a whole number between ${String(MIN_TEMP_RATING_C)}°C and ${String(MAX_TEMP_RATING_C)}°C.`;
    }
  }
  if (input.modelUrl !== undefined && input.modelUrl !== null && input.modelUrl.trim().length > 0) {
    if (!isValidMediaUrl(input.modelUrl.trim())) {
      errors.modelUrl = "Model URL must be a valid http, https, or site-relative (/...) web address.";
    }
  }
  if (input.weightGrams !== undefined && input.weightGrams !== null) {
    if (!Number.isInteger(input.weightGrams) || input.weightGrams < 1 || input.weightGrams > MAX_INT4) {
      errors.weightGrams = "Weight must be a positive whole number of grams.";
    }
  }
  if (input.packedVolumeMl !== undefined && input.packedVolumeMl !== null) {
    if (!Number.isInteger(input.packedVolumeMl) || input.packedVolumeMl < 1 || input.packedVolumeMl > MAX_INT4) {
      errors.packedVolumeMl = "Packed volume must be a positive whole number of millilitres.";
    }
  }
  return errors;
}

function validateCreateProductInput(input: CreateProductInput): Partial<Record<ProductFieldError, string>> {
  const errors = validateProductFields(input);
  if (input.sku.trim().length === 0) {
    errors.sku = "Enter a SKU.";
  }
  if (input.variantLabel.trim().length === 0) {
    errors.variantLabel = "Enter a variant label (e.g. Standard or 2P / Olive).";
  }
  if (!Number.isInteger(input.price) || input.price < MIN_PRODUCT_PRICE || input.price > MAX_INT4) {
    errors.price = `Price must be a whole yen amount between ¥${String(MIN_PRODUCT_PRICE)} and ¥${MAX_INT4.toLocaleString("en-US")}.`;
  }
  if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > MAX_INT4) {
    errors.stock = `Stock must be a whole number between 0 and ${MAX_INT4.toLocaleString("en-US")}.`;
  }
  return errors;
}

function validateVariantFields(input: {
  sku: string;
  label: string;
  price: number;
  stock?: number;
}): Partial<Record<VariantFieldError, string>> {
  const errors: Partial<Record<VariantFieldError, string>> = {};
  if (input.sku.trim().length === 0) {
    errors.sku = "Enter a SKU.";
  }
  if (input.label.trim().length === 0) {
    errors.label = "Enter a variant label.";
  }
  if (!Number.isInteger(input.price) || input.price < MIN_PRODUCT_PRICE || input.price > MAX_INT4) {
    errors.price = `Price must be a whole yen amount between ¥${String(MIN_PRODUCT_PRICE)} and ¥${MAX_INT4.toLocaleString("en-US")}.`;
  }
  if (input.stock !== undefined && (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > MAX_INT4)) {
    errors.stock = `Stock must be a whole number between 0 and ${MAX_INT4.toLocaleString("en-US")}.`;
  }
  return errors;
}

export async function listAllProductsForStaff(): Promise<StaffProductRow[]> {
  const products = await database().product.findMany({
    orderBy: [{ addedAt: "desc" }, { id: "asc" }],
    include: {
      category: { select: { name: true } },
      variants: { orderBy: [{ position: "asc" }, { id: "asc" }], select: { id: true, price: true } },
    },
  });
  const allVariantIds = products.flatMap((p) => p.variants.map((v) => v.id));
  const stockMap = await stockAndHeldForVariants(allVariantIds);
  return products.map((product) => {
    const prices = product.variants.map((v) => v.price);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    let inStock = 0;
    let held = 0;
    for (const v of product.variants) {
      const counts = stockMap.get(v.id) ?? { inStock: 0, held: 0 };
      inStock += counts.inStock;
      held += counts.held;
    }
    return {
      id: product.id,
      name: product.name,
      categoryName: product.category.name,
      minPrice,
      hasMultiplePrices: minPrice !== maxPrice,
      onSale: product.onSale,
      variantCount: product.variants.length,
      inStock,
      held,
    };
  });
}

export async function productForStaffEdit(productId: string): Promise<StaffProductDetail | null> {
  const product = await database().product.findUnique({
    where: { id: productId },
    include: {
      variants: { orderBy: [{ position: "asc" }, { id: "asc" }] },
    },
  });
  if (product === null) {
    return null;
  }
  const stockMap = await stockAndHeldForVariants(product.variants.map((v) => v.id));
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    pictures: product.pictures,
    spinFrames: product.spinFrames,
    weatherTags: product.weatherTags,
    tempRatingC: product.tempRatingC,
    modelUrl: product.modelUrl,
    weightGrams: product.weightGrams,
    packedVolumeMl: product.packedVolumeMl,
    onSale: product.onSale,
    variants: product.variants.map((variant) => {
      const counts = stockMap.get(variant.id) ?? { inStock: 0, held: 0 };
      return {
        id: variant.id,
        sku: variant.sku,
        label: variant.label,
        price: variant.price,
        onSale: variant.onSale,
        position: variant.position,
        inStock: counts.inStock,
        held: counts.held,
      };
    }),
  };
}

export async function lowStockVariantsForStaff(threshold = 5): Promise<LowStockVariant[]> {
  const lowMap = await lowStockCounts(threshold);
  const lowIds = [...lowMap.keys()];
  if (lowIds.length === 0) {
    return [];
  }
  const variants = await database().productVariant.findMany({
    where: {
      id: { in: lowIds },
      onSale: true,
      product: { onSale: true },
    },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          category: { select: { name: true } },
        },
      },
    },
  });
  return variants
    .map((variant) => ({
      variantId: variant.id,
      productId: variant.product.id,
      productName: variant.product.name,
      variantLabel: variant.label,
      sku: variant.sku,
      categoryName: variant.product.category.name,
      inStock: lowMap.get(variant.id) ?? 0,
    }))
    .sort((a, b) => a.inStock - b.inStock || a.productName.localeCompare(b.productName) || a.sku.localeCompare(b.sku));
}

export async function createProduct(input: CreateProductInput): Promise<SaveProductOutcome> {
  const errors = validateCreateProductInput(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, refusal: "validation", errors };
  }

  const trimmedSku = input.sku.trim();
  try {
    return await inTransaction(
      async (transaction) => {
        const category = await transaction.category.findUnique({
          where: { id: input.categoryId },
          select: { id: true },
        });
        if (category === null) {
          return { ok: false, refusal: "validation", errors: { categoryId: "Choose an existing category." } };
        }

        const duplicateSku = await transaction.$queryRaw<{ id: string }[]>`
          SELECT id FROM product_variant WHERE LOWER(sku) = LOWER(${trimmedSku}) LIMIT 1
        `;
        if (duplicateSku.length > 0) {
          return { ok: false, refusal: "validation", errors: { sku: "That SKU is already in use." } };
        }

        const productId = randomUUID();
        const variantId = randomUUID();
        await transaction.product.create({
          data: {
            id: productId,
            categoryId: input.categoryId,
            name: input.name.trim(),
            description: input.description.trim(),
            pictures: input.pictures,
            spinFrames: input.spinFrames ?? [],
            weatherTags: input.weatherTags !== undefined ? normalizeWeatherTags(input.weatherTags).tags : [],
            tempRatingC: input.tempRatingC ?? null,
            modelUrl: input.modelUrl !== undefined && input.modelUrl !== null && input.modelUrl.trim().length > 0 ? input.modelUrl.trim() : null,
            weightGrams: input.weightGrams ?? null,
            packedVolumeMl: input.packedVolumeMl ?? null,
            onSale: input.onSale,
            addedAt: now(),
          },
        });
        await transaction.productVariant.create({
          data: {
            id: variantId,
            productId,
            sku: trimmedSku,
            label: input.variantLabel.trim(),
            price: input.price,
            onSale: true,
            position: 0,
          },
        });
        await createVariantStock(transaction, variantId, input.stock, {
          kind: "staff_adjustment",
          reason: "Initial stock",
        });
        return { ok: true, productId, variantId };
      },
      { timeLimitMs: MANAGE_TIME_LIMIT_MS },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, refusal: "validation", errors: { sku: "That SKU is already in use." } };
    }
    throw error;
  }
}

export async function updateProduct(productId: string, input: UpdateProductInput): Promise<SaveProductOutcome> {
  const errors = validateProductFields(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, refusal: "validation", errors };
  }

  return inTransaction(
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

      await transaction.product.update({
        where: { id: productId },
        data: {
          categoryId: input.categoryId,
          name: input.name.trim(),
          description: input.description.trim(),
          pictures: input.pictures,
          ...(input.spinFrames !== undefined ? { spinFrames: input.spinFrames } : {}),
          ...(input.weatherTags !== undefined ? { weatherTags: normalizeWeatherTags(input.weatherTags).tags } : {}),
          ...(input.tempRatingC !== undefined ? { tempRatingC: input.tempRatingC } : {}),
          ...(input.modelUrl !== undefined
            ? { modelUrl: input.modelUrl !== null && input.modelUrl.trim().length > 0 ? input.modelUrl.trim() : null }
            : {}),
          ...(input.weightGrams !== undefined ? { weightGrams: input.weightGrams } : {}),
          ...(input.packedVolumeMl !== undefined ? { packedVolumeMl: input.packedVolumeMl } : {}),
          onSale: input.onSale,
        },
      });
      return { ok: true, productId };
    },
    { timeLimitMs: MANAGE_TIME_LIMIT_MS },
  );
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

export async function addVariant(productId: string, input: AddVariantInput): Promise<SaveVariantOutcome> {
  const errors = validateVariantFields(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, refusal: "validation", errors };
  }

  const trimmedSku = input.sku.trim();
  try {
    return await inTransaction(
      async (transaction) => {
        const product = await transaction.product.findUnique({
          where: { id: productId },
          select: { id: true },
        });
        if (product === null) {
          return { ok: false, refusal: "product-not-found" };
        }

        const duplicateSku = await transaction.$queryRaw<{ id: string }[]>`
          SELECT id FROM product_variant WHERE LOWER(sku) = LOWER(${trimmedSku}) LIMIT 1
        `;
        if (duplicateSku.length > 0) {
          return { ok: false, refusal: "validation", errors: { sku: "That SKU is already in use." } };
        }

        const maxPos = await transaction.productVariant.aggregate({
          where: { productId },
          _max: { position: true },
        });
        const position = (maxPos._max.position ?? -1) + 1;
        const variantId = randomUUID();

        await transaction.productVariant.create({
          data: {
            id: variantId,
            productId,
            sku: trimmedSku,
            label: input.label.trim(),
            price: input.price,
            onSale: input.onSale,
            position,
          },
        });
        await createVariantStock(transaction, variantId, input.stock, {
          kind: "staff_adjustment",
          reason: "Initial stock",
        });
        return { ok: true, variantId, productId };
      },
      { timeLimitMs: MANAGE_TIME_LIMIT_MS },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, refusal: "validation", errors: { sku: "That SKU is already in use." } };
    }
    throw error;
  }
}

export async function updateVariant(variantId: string, input: UpdateVariantInput): Promise<SaveVariantOutcome> {
  const errors = validateVariantFields(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, refusal: "validation", errors };
  }

  const trimmedSku = input.sku.trim();
  try {
    return await inTransaction(
      async (transaction) => {
        const existing = await transaction.productVariant.findUnique({
          where: { id: variantId },
          select: { id: true, productId: true },
        });
        if (existing === null) {
          return { ok: false, refusal: "variant-not-found" };
        }

        const duplicateSku = await transaction.$queryRaw<{ id: string }[]>`
          SELECT id FROM product_variant WHERE LOWER(sku) = LOWER(${trimmedSku}) AND id <> ${variantId} LIMIT 1
        `;
        if (duplicateSku.length > 0) {
          return { ok: false, refusal: "validation", errors: { sku: "That SKU is already in use." } };
        }

        await transaction.productVariant.update({
          where: { id: variantId },
          data: {
            sku: trimmedSku,
            label: input.label.trim(),
            price: input.price,
            onSale: input.onSale,
          },
        });
        return { ok: true, variantId, productId: existing.productId };
      },
      { timeLimitMs: MANAGE_TIME_LIMIT_MS },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, refusal: "validation", errors: { sku: "That SKU is already in use." } };
    }
    throw error;
  }
}

export async function setVariantOnSale(
  variantId: string,
  onSale: boolean,
): Promise<{ ok: true; productId: string } | { ok: false; refusal: "variant-not-found" }> {
  const existing = await database().productVariant.findUnique({
    where: { id: variantId },
    select: { id: true, productId: true },
  });
  if (existing === null) {
    return { ok: false, refusal: "variant-not-found" };
  }
  await database().productVariant.update({
    where: { id: variantId },
    data: { onSale },
  });
  return { ok: true, productId: existing.productId };
}

export async function adjustVariantStockForStaff(
  variantId: string,
  newStock: number,
  reason: string,
): Promise<AdjustStockOutcome> {
  return inTransaction(
    async (transaction) => {
      const outcome = await setVariantStock(transaction, variantId, newStock, reason);
      if (!outcome.ok) {
        return outcome;
      }
      return { ok: true };
    },
    { timeLimitMs: MANAGE_TIME_LIMIT_MS },
  );
}

export async function variantLedgerForStaff(variantId: string): Promise<StaffVariantLedger | null> {
  const variant = await database().productVariant.findUnique({
    where: { id: variantId },
    include: { product: { select: { id: true, name: true } } },
  });
  if (variant === null) {
    return null;
  }
  const [stockMap, entries] = await Promise.all([
    stockAndHeldForVariants([variant.id]),
    ledgerForVariant(variant.id),
  ]);
  const counts = stockMap.get(variant.id) ?? { inStock: 0, held: 0 };
  return {
    variantId: variant.id,
    productId: variant.product.id,
    productName: variant.product.name,
    sku: variant.sku,
    label: variant.label,
    inStock: counts.inStock,
    held: counts.held,
    entries,
  };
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

  try {
    return await inTransaction(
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
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, refusal: "name-in-use" };
    }
    throw error;
  }
}

export async function renameCategory(categoryId: string, rawName: string): Promise<CategoryMutationOutcome> {
  const name = rawName.trim();
  if (name.length === 0) {
    return { ok: false, refusal: "name-missing" };
  }

  try {
    return await inTransaction(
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
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, refusal: "name-in-use" };
    }
    throw error;
  }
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
