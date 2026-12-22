"use client";

import { useActionState } from "react";
import type { StaffCategoryRow } from "@/catalogue";
import {
  addCategoryFromForm,
  deleteCategoryFromForm,
  renameCategoryFromForm,
  type CategoryActionState,
} from "./actions";

const EMPTY_ADD: CategoryActionState = { name: "", message: null };

export function AddCategoryForm() {
  const [state, formAction, pending] = useActionState(addCategoryFromForm, EMPTY_ADD);
  return (
    <form action={formAction} noValidate className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          New category name
          <input name="name" type="text" defaultValue={state.name} className="brand-input" />
        </label>
        <button type="submit" disabled={pending} className="brand-btn-primary">
          Add category
        </button>
      </div>
      {!pending && state.message !== null && (
        <p role="alert" className="text-sm font-medium text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function CategoryRowControls({ category }: { category: StaffCategoryRow }) {
  const [renameState, renameAction, renamePending] = useActionState(renameCategoryFromForm, {
    name: category.name,
    message: null,
  });
  const [deleteState, deleteAction, deletePending] = useActionState(deleteCategoryFromForm, {
    message: null,
  });

  return (
    <li className="flex flex-col gap-2 p-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form action={renameAction} noValidate className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="categoryId" value={category.id} />
          <input
            name="name"
            type="text"
            aria-label={`Category name for ${category.name}`}
            defaultValue={renameState.name}
            className="brand-input w-56 py-1.5 text-sm"
          />
          <button type="submit" disabled={renamePending} className="brand-btn-secondary py-1.5 text-sm">
            Rename
          </button>
        </form>
        <div className="flex items-center gap-4">
          <span className="tabular-nums text-sm text-ink-muted">
            {String(category.productCount)} {category.productCount === 1 ? "product" : "products"}
          </span>
          <form action={deleteAction}>
            <input type="hidden" name="categoryId" value={category.id} />
            <button type="submit" disabled={deletePending} className="brand-btn-danger py-1 text-xs">
              Delete
            </button>
          </form>
        </div>
      </div>
      {!renamePending && renameState.message !== null && (
        <p role="alert" className="text-sm font-medium text-danger">
          {renameState.message}
        </p>
      )}
      {!deletePending && deleteState.message !== null && (
        <p role="alert" className="text-sm font-medium text-danger">
          {deleteState.message}
        </p>
      )}
    </li>
  );
}
