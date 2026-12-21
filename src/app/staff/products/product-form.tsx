"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveProductFromForm, type ProductFormState, type ProductFormValues } from "./actions";

interface ProductFormProps {
  productId?: string;
  initialValues: ProductFormValues;
  categories: { id: string; name: string }[];
  submitLabel: string;
}

export function ProductForm({
  productId,
  initialValues,
  categories,
  submitLabel,
}: ProductFormProps) {
  const initialState: ProductFormState = {
    values: initialValues,
    errors: {},
    message: null,
  };
  const [state, formAction, pending] = useActionState(saveProductFromForm, initialState);
  const isNew = productId === undefined;

  return (
    <form action={formAction} noValidate className="flex max-w-xl flex-col gap-4">
      {productId !== undefined && <input type="hidden" name="productId" value={productId} />}
      {!pending && state.message !== null && (
        <p role="alert" className="text-red-700">
          {state.message}
        </p>
      )}

      <label className="flex flex-col gap-1">
        Name
        <input
          name="name"
          type="text"
          defaultValue={state.values.name}
          className="rounded border border-stone-400 p-2"
        />
        {state.errors.name !== undefined && <span className="text-sm text-red-700">{state.errors.name}</span>}
      </label>

      <label className="flex flex-col gap-1">
        Category
        <select
          name="categoryId"
          defaultValue={state.values.categoryId}
          className="rounded border border-stone-400 bg-white p-2"
        >
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {state.errors.categoryId !== undefined && (
          <span className="text-sm text-red-700">{state.errors.categoryId}</span>
        )}
      </label>

      <label className="flex flex-col gap-1">
        Description
        <textarea
          name="description"
          rows={4}
          defaultValue={state.values.description}
          className="rounded border border-stone-400 p-2"
        />
        {state.errors.description !== undefined && (
          <span className="text-sm text-red-700">{state.errors.description}</span>
        )}
      </label>

      {isNew && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              Initial variant SKU
              <input
                name="sku"
                type="text"
                defaultValue={state.values.sku ?? ""}
                placeholder="e.g. HCS-LANTERN-01"
                className="rounded border border-stone-400 p-2"
              />
              {state.errors.sku !== undefined && <span className="text-sm text-red-700">{state.errors.sku}</span>}
            </label>

            <label className="flex flex-col gap-1">
              Initial variant label
              <input
                name="variantLabel"
                type="text"
                defaultValue={state.values.variantLabel ?? "Standard"}
                placeholder="e.g. Standard or 2P / Olive"
                className="rounded border border-stone-400 p-2"
              />
              {state.errors.variantLabel !== undefined && (
                <span className="text-sm text-red-700">{state.errors.variantLabel}</span>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              Price (JPY, min ¥50)
              <input
                name="price"
                type="text"
                inputMode="numeric"
                defaultValue={state.values.price ?? ""}
                className="rounded border border-stone-400 p-2"
              />
              {state.errors.price !== undefined && (
                <span className="text-sm text-red-700">{state.errors.price}</span>
              )}
            </label>

            <label className="flex flex-col gap-1">
              Initial stock
              <input
                name="stock"
                type="text"
                inputMode="numeric"
                defaultValue={state.values.stock ?? "0"}
                className="rounded border border-stone-400 p-2"
              />
              {state.errors.stock !== undefined && (
                <span className="text-sm text-red-700">{state.errors.stock}</span>
              )}
            </label>
          </div>
        </>
      )}

      <label className="flex flex-col gap-1">
        Picture URLs (one per line, optional)
        <textarea
          name="pictures"
          rows={3}
          defaultValue={state.values.pictures}
          className="rounded border border-stone-400 p-2"
        />
        {state.errors.pictures !== undefined && (
          <span className="text-sm text-red-700">{state.errors.pictures}</span>
        )}
      </label>

      <label className="flex items-center gap-2">
        <input name="onSale" type="checkbox" defaultChecked={state.values.onSale} />
        On sale (visible to customers)
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-stone-800 px-4 py-2 text-white disabled:opacity-60"
        >
          {submitLabel}
        </button>
        <Link href="/staff/products" className="underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
