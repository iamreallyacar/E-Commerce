"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { StaffVariantRow } from "@/catalogue";
import {
  addVariantFromForm,
  adjustVariantStockAction,
  toggleVariantOnSaleAction,
  updateVariantFromForm,
  type StockAdjustState,
  type VariantFormState,
} from "../actions";

const EMPTY_ADD_STATE: VariantFormState = {
  values: { sku: "", label: "", price: "", stock: "0", onSale: true },
  errors: {},
  message: null,
};

function VariantEditorCard({ productId, variant }: { productId: string; variant: StaffVariantRow }) {
  const initialEditState: VariantFormState = {
    values: {
      sku: variant.sku,
      label: variant.label,
      price: String(variant.price),
      onSale: variant.onSale,
    },
    errors: {},
    message: null,
  };
  const initialStockState: StockAdjustState = {
    values: { stock: String(variant.inStock), reason: "" },
    message: null,
  };

  const [editState, editAction, editPending] = useActionState(
    updateVariantFromForm.bind(null, variant.id, productId),
    initialEditState,
  );
  const [stockState, stockAction, stockPending] = useActionState(
    adjustVariantStockAction.bind(null, variant.id, productId),
    initialStockState,
  );

  return (
    <div className="space-y-4 rounded-lg border border-stone-300 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold">
            {variant.label} <span className="text-sm font-normal text-stone-600">({variant.sku})</span>
          </h3>
          <p className="text-sm text-stone-600">
            Status: {variant.onSale ? "On sale" : "Off sale"} · Stock: {String(variant.inStock)}
            {variant.held > 0 ? ` (${String(variant.held)} held)` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link
            href={`/staff/products/${productId}/variants/${variant.id}/ledger`}
            className="underline"
          >
            View ledger
          </Link>
          <form action={toggleVariantOnSaleAction}>
            <input type="hidden" name="variantId" value={variant.id} />
            <input type="hidden" name="productId" value={productId} />
            <input type="hidden" name="onSale" value={variant.onSale ? "false" : "true"} />
            <button type="submit" className="underline">
              {variant.onSale ? "Take off sale" : "Put back on sale"}
            </button>
          </form>
        </div>
      </div>

      <form action={editAction} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm">
          SKU
          <input
            name="sku"
            type="text"
            defaultValue={editState.values.sku}
            className="rounded border border-stone-400 p-1.5"
          />
          {editState.errors.sku && <span className="text-xs text-red-700">{editState.errors.sku}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Label
          <input
            name="label"
            type="text"
            defaultValue={editState.values.label}
            className="rounded border border-stone-400 p-1.5"
          />
          {editState.errors.label && <span className="text-xs text-red-700">{editState.errors.label}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Price (JPY)
          <input
            name="price"
            type="text"
            inputMode="numeric"
            defaultValue={editState.values.price}
            className="rounded border border-stone-400 p-1.5"
          />
          {editState.errors.price && <span className="text-xs text-red-700">{editState.errors.price}</span>}
        </label>

        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input name="onSale" type="checkbox" defaultChecked={editState.values.onSale} />
            On sale
          </label>
          <button
            type="submit"
            disabled={editPending}
            className="rounded bg-stone-800 px-3 py-1.5 text-sm text-white disabled:opacity-60"
          >
            Save variant
          </button>
        </div>
      </form>
      {editState.message && (
        <p role="status" className={`text-sm ${editState.ok ? "text-green-700" : "text-red-700"}`}>
          {editState.message}
        </p>
      )}

      <form action={stockAction} noValidate className="grid grid-cols-1 gap-3 border-t border-stone-200 pt-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm">
          New stock{variant.held > 0 ? ` (min ${String(variant.held)} held)` : ""}
          <input
            name="stock"
            type="text"
            inputMode="numeric"
            defaultValue={stockState.values.stock}
            className="rounded border border-stone-400 p-1.5"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Adjustment reason
          <input
            name="reason"
            type="text"
            defaultValue={stockState.values.reason}
            placeholder="e.g. Received shipment, Cycle count"
            className="rounded border border-stone-400 p-1.5"
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={stockPending}
            className="w-full rounded border border-stone-600 px-3 py-1.5 text-sm font-medium hover:bg-stone-100 disabled:opacity-60"
          >
            Adjust stock
          </button>
        </div>
      </form>
      {stockState.message && (
        <p role="status" className={`text-sm ${stockState.ok ? "text-green-700" : "text-red-700"}`}>
          {stockState.message}
        </p>
      )}
    </div>
  );
}

export function VariantsManager({ productId, variants }: { productId: string; variants: StaffVariantRow[] }) {
  const [addState, addAction, addPending] = useActionState(
    addVariantFromForm.bind(null, productId),
    EMPTY_ADD_STATE,
  );

  return (
    <section className="space-y-4 border-t border-stone-300 pt-6">
      <h2 className="text-xl font-semibold">Variants ({String(variants.length)})</h2>

      <div className="space-y-4">
        {variants.map((variant) => (
          <VariantEditorCard key={variant.id} productId={productId} variant={variant} />
        ))}
      </div>

      <div className="rounded-lg border border-stone-300 bg-stone-50 p-4">
        <h3 className="mb-3 font-semibold">Add variant</h3>
        <form action={addAction} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            SKU
            <input
              name="sku"
              type="text"
              defaultValue={addState.values.sku}
              placeholder="e.g. HCS-TENT-3P-SND"
              className="rounded border border-stone-400 bg-white p-1.5"
            />
            {addState.errors.sku && <span className="text-xs text-red-700">{addState.errors.sku}</span>}
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Label
            <input
              name="label"
              type="text"
              defaultValue={addState.values.label}
              placeholder="e.g. 3P / Sand"
              className="rounded border border-stone-400 bg-white p-1.5"
            />
            {addState.errors.label && <span className="text-xs text-red-700">{addState.errors.label}</span>}
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Price (JPY, min ¥50)
            <input
              name="price"
              type="text"
              inputMode="numeric"
              defaultValue={addState.values.price}
              className="rounded border border-stone-400 bg-white p-1.5"
            />
            {addState.errors.price && <span className="text-xs text-red-700">{addState.errors.price}</span>}
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Initial stock
            <input
              name="stock"
              type="text"
              inputMode="numeric"
              defaultValue={addState.values.stock ?? "0"}
              className="rounded border border-stone-400 bg-white p-1.5"
            />
            {addState.errors.stock && <span className="text-xs text-red-700">{addState.errors.stock}</span>}
          </label>

          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input name="onSale" type="checkbox" defaultChecked={addState.values.onSale} />
            On sale
          </label>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={addPending}
              className="rounded bg-stone-800 px-4 py-1.5 text-sm text-white disabled:opacity-60"
            >
              Add variant
            </button>
          </div>
        </form>
        {addState.message && (
          <p role="status" className={`mt-2 text-sm ${addState.ok ? "text-green-700" : "text-red-700"}`}>
            {addState.message}
          </p>
        )}
      </div>
    </section>
  );
}
