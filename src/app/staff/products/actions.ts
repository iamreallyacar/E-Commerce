"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createProduct, setProductOnSale, updateProduct, type ProductFieldError } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface ProductFormValues {
  name: string;
  description: string;
  categoryId: string;
  price: string;
  stock: string;
  pictures: string;
  onSale: boolean;
}

export interface ProductFormState {
  values: ProductFormValues;
  errors: Partial<Record<ProductFieldError, string>>;
  message: string | null;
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

export async function saveProductFromForm(
  _previous: ProductFormState,
  form: FormData,
): Promise<ProductFormState> {
  const viewer = await whoIsAsking();
  const values: ProductFormValues = {
    name: textFrom(form, "name"),
    description: textFrom(form, "description"),
    categoryId: textFrom(form, "categoryId"),
    price: textFrom(form, "price"),
    stock: textFrom(form, "stock"),
    pictures: textFrom(form, "pictures"),
    onSale: form.get("onSale") === "on",
  };

  if (viewer === null || viewer.role !== "staff") {
    return { values, errors: {}, message: "You don't have access to this action." };
  }

  const productId = textFrom(form, "productId");
  const input = {
    name: values.name,
    description: values.description,
    categoryId: values.categoryId,
    price: parseWholeNumber(values.price),
    stock: parseWholeNumber(values.stock),
    pictures: parsePictures(values.pictures),
    onSale: values.onSale,
  };

  const outcome =
    productId.length > 0 ? await updateProduct(productId, input) : await createProduct(input);

  if (!outcome.ok) {
    if (outcome.refusal === "validation") {
      return { values, errors: outcome.errors, message: "Please fix the highlighted fields." };
    }
    if (outcome.refusal === "below-held") {
      return {
        values,
        errors: {
          stock: `Stock cannot be lower than the ${String(outcome.heldCount)} unit(s) currently held for paying customers.`,
        },
        message: "Please fix the highlighted fields.",
      };
    }
    return { values, errors: {}, message: "Product not found." };
  }

  revalidatePath("/staff/products");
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
  revalidatePath("/staff");
  revalidatePath("/");
}
