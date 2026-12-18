"use server";

import { revalidatePath } from "next/cache";
import { createCategory, deleteCategory, renameCategory, type CategoryMutationOutcome } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface CategoryActionState {
  name: string;
  message: string | null;
}

type CategoryRefusal = Extract<CategoryMutationOutcome, { ok: false }>["refusal"];

const REFUSAL_MESSAGES: Record<CategoryRefusal, string> = {
  "name-missing": "Enter a category name.",
  "name-in-use": "A category with this name already exists.",
  "category-not-found": "Category not found.",
  "has-products": "Cannot delete a category that still has products.",
};

function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}

export async function addCategoryFromForm(
  _previous: CategoryActionState,
  form: FormData,
): Promise<CategoryActionState> {
  const name = textFrom(form, "name");
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return { name, message: "You don't have access to this action." };
  }
  const outcome = await createCategory(name);
  if (!outcome.ok) {
    return { name, message: REFUSAL_MESSAGES[outcome.refusal] };
  }
  revalidatePath("/staff/categories");
  revalidatePath("/categories");
  return { name: "", message: null };
}

export async function renameCategoryFromForm(
  _previous: CategoryActionState,
  form: FormData,
): Promise<CategoryActionState> {
  const categoryId = textFrom(form, "categoryId");
  const name = textFrom(form, "name");
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return { name, message: "You don't have access to this action." };
  }
  const outcome = await renameCategory(categoryId, name);
  if (!outcome.ok) {
    return { name, message: REFUSAL_MESSAGES[outcome.refusal] };
  }
  revalidatePath("/staff/categories");
  revalidatePath("/categories");
  return { name: name.trim(), message: null };
}

export async function deleteCategoryFromForm(
  _previous: { message: string | null },
  form: FormData,
): Promise<{ message: string | null }> {
  const categoryId = textFrom(form, "categoryId");
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return { message: "You don't have access to this action." };
  }
  const outcome = await deleteCategory(categoryId);
  if (!outcome.ok) {
    return { message: REFUSAL_MESSAGES[outcome.refusal] };
  }
  revalidatePath("/staff/categories");
  revalidatePath("/categories");
  return { message: null };
}
