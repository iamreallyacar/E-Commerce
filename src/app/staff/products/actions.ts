"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addVariant,
  adjustVariantStockForStaff,
  createProduct,
  setProductOnSale,
  setVariantOnSale,
  updateProduct,
  updateVariant,
  type ProductFieldError,
  type VariantFieldError,
} from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface ProductFormValues {
  name: string;
  description: string;
  categoryId: string;
  pictures: string;
  spinFrames: string;
  weatherTags: string[];
  tempRatingC: string;
  modelUrl: string;
  weightGrams: string;
  packedVolumeMl: string;
  onSale: boolean;
  sku?: string;
  variantLabel?: string;
  price?: string;
  stock?: string;
}

export interface ProductFormState {
  values: ProductFormValues;
  errors: Partial<Record<ProductFieldError, string>>;
  message: string | null;
}

export interface VariantFormValues {
  sku: string;
  label: string;
  price: string;
  stock?: string;
  onSale: boolean;
}

export interface VariantFormState {
  values: VariantFormValues;
  errors: Partial<Record<VariantFieldError, string>>;
  message: string | null;
  ok?: boolean;
}

export interface StockAdjustState {
  values: { stock: string; reason: string };
  message: string | null;
  ok?: boolean;
}

function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}

function parseWholeNumber(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return Number.NaN;
  }
  return Number.parseInt(trimmed, 10);
}

function parsePictures(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function parseOptionalTempC(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!/^-?\d+$/.test(trimmed)) {
    return Number.NaN;
  }
  return Number.parseInt(trimmed, 10);
}

function parseOptionalPositiveInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!/^\d+$/.test(trimmed)) {
    return Number.NaN;
  }
  return Number.parseInt(trimmed, 10);
}

function parseWeatherTags(form: FormData): string[] {
  return form
    .getAll("weatherTags")
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

export async function saveProductFromForm(
  _previous: ProductFormState,
  form: FormData,
): Promise<ProductFormState> {
  const viewer = await whoIsAsking();
  const productId = textFrom(form, "productId");
  const isNew = productId.length === 0;

  const values: ProductFormValues = {
    name: textFrom(form, "name"),
    description: textFrom(form, "description"),
    categoryId: textFrom(form, "categoryId"),
    pictures: textFrom(form, "pictures"),
    spinFrames: textFrom(form, "spinFrames"),
    weatherTags: parseWeatherTags(form),
    tempRatingC: textFrom(form, "tempRatingC"),
    modelUrl: textFrom(form, "modelUrl"),
    weightGrams: textFrom(form, "weightGrams"),
    packedVolumeMl: textFrom(form, "packedVolumeMl"),
    onSale: form.get("onSale") === "on",
    ...(isNew
      ? {
          sku: textFrom(form, "sku"),
          variantLabel: textFrom(form, "variantLabel"),
          price: textFrom(form, "price"),
          stock: textFrom(form, "stock"),
        }
      : {}),
  };

  if (viewer === null || viewer.role !== "staff") {
    return { values, errors: {}, message: "You don't have access to this action." };
  }

  const outcome = isNew
    ? await createProduct({
        name: values.name,
        description: values.description,
        categoryId: values.categoryId,
        pictures: parsePictures(values.pictures),
        spinFrames: parsePictures(values.spinFrames),
        weatherTags: values.weatherTags,
        tempRatingC: parseOptionalTempC(values.tempRatingC),
        modelUrl: values.modelUrl.trim().length > 0 ? values.modelUrl.trim() : null,
        weightGrams: parseOptionalPositiveInt(values.weightGrams),
        packedVolumeMl: parseOptionalPositiveInt(values.packedVolumeMl),
        onSale: values.onSale,
        sku: values.sku ?? "",
        variantLabel: values.variantLabel ?? "",
        price: parseWholeNumber(values.price ?? ""),
        stock: parseWholeNumber(values.stock ?? ""),
      })
    : await updateProduct(productId, {
        name: values.name,
        description: values.description,
        categoryId: values.categoryId,
        pictures: parsePictures(values.pictures),
        spinFrames: parsePictures(values.spinFrames),
        weatherTags: values.weatherTags,
        tempRatingC: parseOptionalTempC(values.tempRatingC),
        modelUrl: values.modelUrl.trim().length > 0 ? values.modelUrl.trim() : null,
        weightGrams: parseOptionalPositiveInt(values.weightGrams),
        packedVolumeMl: parseOptionalPositiveInt(values.packedVolumeMl),
        onSale: values.onSale,
      });

  if (!outcome.ok) {
    if (outcome.refusal === "validation") {
      return { values, errors: outcome.errors, message: "Please fix the highlighted fields." };
    }
    return { values, errors: {}, message: "Product not found." };
  }

  revalidatePath("/staff/products");
  revalidatePath(`/staff/products/${outcome.productId}`);
  revalidatePath(`/products/${outcome.productId}`);
  revalidatePath("/staff");
  revalidatePath("/");
  redirect("/staff/products");
}

export async function toggleProductOnSaleAction(form: FormData): Promise<void> {
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return;
  }
  const productId = textFrom(form, "productId");
  const nextOnSale = textFrom(form, "onSale") === "true";
  if (productId.length === 0) {
    return;
  }
  await setProductOnSale(productId, nextOnSale);
  revalidatePath("/staff/products");
  revalidatePath(`/staff/products/${productId}`);
  revalidatePath("/staff");
  revalidatePath("/");
}

export async function addVariantFromForm(
  productId: string,
  _previous: VariantFormState,
  form: FormData,
): Promise<VariantFormState> {
  const values: VariantFormValues = {
    sku: textFrom(form, "sku"),
    label: textFrom(form, "label"),
    price: textFrom(form, "price"),
    stock: textFrom(form, "stock"),
    onSale: form.get("onSale") === "on",
  };
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return { values, errors: {}, message: "You don't have access to this action." };
  }

  const outcome = await addVariant(productId, {
    sku: values.sku,
    label: values.label,
    price: parseWholeNumber(values.price),
    stock: parseWholeNumber(values.stock ?? ""),
    onSale: values.onSale,
  });

  if (!outcome.ok) {
    if (outcome.refusal === "validation") {
      return { values, errors: outcome.errors, message: "Please fix the highlighted fields." };
    }
    return { values, errors: {}, message: "Product not found." };
  }

  revalidatePath(`/staff/products/${productId}`);
  revalidatePath("/staff/products");
  revalidatePath("/staff");
  revalidatePath("/");
  return {
    values: { sku: "", label: "", price: "", stock: "0", onSale: true },
    errors: {},
    message: "Variant added.",
    ok: true,
  };
}

export async function updateVariantFromForm(
  variantId: string,
  productId: string,
  _previous: VariantFormState,
  form: FormData,
): Promise<VariantFormState> {
  const values: VariantFormValues = {
    sku: textFrom(form, "sku"),
    label: textFrom(form, "label"),
    price: textFrom(form, "price"),
    onSale: form.get("onSale") === "on",
  };
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return { values, errors: {}, message: "You don't have access to this action." };
  }

  const outcome = await updateVariant(variantId, {
    sku: values.sku,
    label: values.label,
    price: parseWholeNumber(values.price),
    onSale: values.onSale,
  });

  if (!outcome.ok) {
    if (outcome.refusal === "validation") {
      return { values, errors: outcome.errors, message: "Please fix the highlighted fields." };
    }
    return { values, errors: {}, message: "Variant not found." };
  }

  revalidatePath(`/staff/products/${productId}`);
  revalidatePath("/staff/products");
  revalidatePath("/staff");
  revalidatePath("/");
  return { values, errors: {}, message: "Variant saved.", ok: true };
}

export async function toggleVariantOnSaleAction(form: FormData): Promise<void> {
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return;
  }
  const variantId = textFrom(form, "variantId");
  const productId = textFrom(form, "productId");
  const nextOnSale = textFrom(form, "onSale") === "true";
  if (variantId.length === 0) {
    return;
  }
  await setVariantOnSale(variantId, nextOnSale);
  if (productId.length > 0) {
    revalidatePath(`/staff/products/${productId}`);
  }
  revalidatePath("/staff/products");
  revalidatePath("/staff");
  revalidatePath("/");
}

export async function adjustVariantStockAction(
  variantId: string,
  productId: string,
  _previous: StockAdjustState,
  form: FormData,
): Promise<StockAdjustState> {
  const rawStock = textFrom(form, "stock");
  const reason = textFrom(form, "reason");
  const values = { stock: rawStock, reason };
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return { values, message: "You don't have access to this action." };
  }

  const newStock = parseWholeNumber(rawStock);
  const outcome = await adjustVariantStockForStaff(variantId, newStock, reason);
  if (!outcome.ok) {
    if (outcome.refusal === "below-held") {
      return {
        values,
        message: `Stock cannot be lower than the ${String(outcome.heldCount)} unit(s) currently held for paying customers.`,
      };
    }
    if (outcome.refusal === "reason-required") {
      return { values, message: "Enter a reason for the stock adjustment." };
    }
    if (outcome.refusal === "invalid-stock") {
      return { values, message: "Stock must be a whole number of 0 or more." };
    }
    return { values, message: "Variant not found." };
  }

  revalidatePath(`/staff/products/${productId}`);
  revalidatePath(`/staff/products/${productId}/variants/${variantId}/ledger`);
  revalidatePath("/staff/products");
  revalidatePath("/staff");
  revalidatePath("/");
  return { values: { stock: String(newStock), reason: "" }, message: "Stock adjusted.", ok: true };
}
