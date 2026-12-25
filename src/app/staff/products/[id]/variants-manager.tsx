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
    <div className="brand-card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-foreground">
            {variant.label}{" "}
            <span className="font-mono text-xs font-normal text-ink-muted">({variant.sku})</span>
          </h3>
          <p className="mt-0.5 text-sm text-ink-muted tabular-nums">
            Status: {variant.onSale ? "On sale" : "Off sale"} · Stock: {String(variant.inStock)}
            {variant.held > 0 ? ` (${String(variant.held)} held)` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link
            href={`/staff/products/${productId}/variants/${variant.id}/ledger`}
            className="brand-link"
          >
            View ledger
          </Link>
          <form action={toggleVariantOnSaleAction}>
            <input type="hidden" name="variantId" value={variant.id} />
            <input type="hidden" name="productId" value={productId} />
            <input type="hidden" name="onSale" value={variant.onSale ? "false" : "true"} />
            <button type="submit" className="brand-link cursor-pointer">
              {variant.onSale ? "Take off sale" : "Put back on sale"}
            </button>
          </form>
        </div>
      </div>

      <form action={editAction} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          SKU
          <input name="sku" type="text" defaultValue={editState.values.sku} className="brand-input" />
          {editState.errors.sku && <span className="text-xs text-danger">{editState.errors.sku}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          Label
          <input name="label" type="text" defaultValue={editState.values.label} className="brand-input" />
          {editState.errors.label && <span className="text-xs text-danger">{editState.errors.label}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          Price (JPY)
          <input
            name="price"
            type="text"
            inputMode="numeric"
            defaultValue={editState.values.price}
            className="brand-input tabular-nums"
          />
          {editState.errors.price && <span className="text-xs text-danger">{editState.errors.price}</span>}
        </label>

        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input name="onSale" type="checkbox" defaultChecked={editState.values.onSale} className="accent-forest" />
            On sale
          </label>
          <button type="submit" disabled={editPending} className="brand-btn-primary text-sm">
            Save variant
          </button>
        </div>
      </form>
      {editState.message && (
        <p role="status" className={editState.ok ? "brand-alert-success text-sm" : "brand-alert-error text-sm"}>
          {editState.message}
        </p>
      )}

      <form
        action={stockAction}
        noValidate
        className="grid grid-cols-1 gap-3 border-t border-border-subtle pt-4 sm:grid-cols-4"
      >
        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          New stock{variant.held > 0 ? ` (min ${String(variant.held)} held)` : ""}
          <input
            name="stock"
            type="text"
            inputMode="numeric"
            defaultValue={stockState.values.stock}
            className="brand-input tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-foreground sm:col-span-2">
          Adjustment reason
          <input
            name="reason"
            type="text"
            defaultValue={stockState.values.reason}
            placeholder="e.g. Received shipment, Cycle count"
            className="brand-input"
          />
        </label>

        <div className="flex items-end">
          <button type="submit" disabled={stockPending} className="brand-btn-secondary w-full text-sm">
            Adjust stock
          </button>
        </div>
      </form>
      {stockState.message && (
        <p role="status" className={stockState.ok ? "brand-alert-success text-sm" : "brand-alert-error text-sm"}>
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
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Variants ({String(variants.length)})</h2>

      <div className="space-y-4">
        {variants.map((variant) => (
          <VariantEditorCard
            key={`${variant.id}-${String(variant.onSale)}-${String(variant.inStock)}-${variant.sku}-${variant.label}-${String(variant.price)}`}
            productId={productId}
            variant={variant}
          />
        ))}
      </div>

      <div className="brand-panel p-5">
        <h3 className="mb-3 font-semibold text-foreground">Add variant</h3>
        <form action={addAction} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
            SKU
            <input
              name="sku"
              type="text"
              defaultValue={addState.values.sku}
              placeholder="e.g. HCS-TENT-3P-SND"
              className="brand-input"
            />
            {addState.errors.sku && <span className="text-xs text-danger">{addState.errors.sku}</span>}
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
            Label
            <input
              name="label"
              type="text"
              defaultValue={addState.values.label}
              placeholder="e.g. 3P / Sand"
              className="brand-input"
            />
            {addState.errors.label && <span className="text-xs text-danger">{addState.errors.label}</span>}
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
            Price (JPY, min ¥50)
            <input
              name="price"
              type="text"
              inputMode="numeric"
              defaultValue={addState.values.price}
              className="brand-input tabular-nums"
            />
            {addState.errors.price && <span className="text-xs text-danger">{addState.errors.price}</span>}
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
            Initial stock
            <input
              name="stock"
              type="text"
              inputMode="numeric"
              defaultValue={addState.values.stock ?? "0"}
              className="brand-input tabular-nums"
            />
            {addState.errors.stock && <span className="text-xs text-danger">{addState.errors.stock}</span>}
          </label>

          <label className="flex items-center gap-2 text-sm text-foreground sm:col-span-2">
            <input name="onSale" type="checkbox" defaultChecked={addState.values.onSale} className="accent-forest" />
            On sale
          </label>

          <div className="sm:col-span-2">
            <button type="submit" disabled={addPending} className="brand-btn-primary text-sm">
              Add variant
            </button>
          </div>
        </form>
        {addState.message && (
          <p
            role="status"
            className={`mt-3 text-sm ${addState.ok ? "brand-alert-success" : "brand-alert-error"}`}
          >
            {addState.message}
          </p>
        )}
      </div>
    </section>
  );
}
