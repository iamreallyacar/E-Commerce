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
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          New category name
          <input
            name="name"
            type="text"
            defaultValue={state.name}
            className="rounded border border-stone-400 p-2"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-stone-800 px-4 py-2 text-white disabled:opacity-60"
        >
          Add category
        </button>
      </div>
      {!pending && state.message !== null && (
        <p role="alert" className="text-sm text-red-700">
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
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form action={renameAction} noValidate className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="categoryId" value={category.id} />
          <input
            name="name"
            type="text"
            aria-label={`Category name for ${category.name}`}
            defaultValue={renameState.name}
            className="rounded border border-stone-400 p-1.5"
          />
          <button
            type="submit"
            disabled={renamePending}
            className="rounded border border-stone-400 px-3 py-1.5 text-sm disabled:opacity-60"
          >
            Rename
          </button>
        </form>
        <div className="flex items-center gap-4">
          <span className="text-sm text-stone-600">
            {String(category.productCount)} {category.productCount === 1 ? "product" : "products"}
          </span>
          <form action={deleteAction}>
            <input type="hidden" name="categoryId" value={category.id} />
            <button
              type="submit"
              disabled={deletePending}
              className="text-sm text-red-700 underline disabled:opacity-60"
            >
              Delete
            </button>
          </form>
        </div>
      </div>
      {!renamePending && renameState.message !== null && (
        <p role="alert" className="text-sm text-red-700">
          {renameState.message}
        </p>
      )}
      {!deletePending && deleteState.message !== null && (
        <p role="alert" className="text-sm text-red-700">
          {deleteState.message}
        </p>
      )}
    </li>
  );
}
