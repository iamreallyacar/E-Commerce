"use client";

import { useActionState, useState } from "react";
import type { ShownVariant } from "@/catalogue";
import { yen } from "@/pages-support/showing";
import { addToCartFromProduct, type AddToCartState } from "./actions";

const EMPTY_STATE: AddToCartState = { message: null };

interface VariantPurchasePanelProps {
  variants: ShownVariant[];
  canShop: boolean;
}

export function VariantPurchasePanel({ variants, canShop }: VariantPurchasePanelProps) {
  const defaultVariant = variants.find((v) => v.available > 0) ?? variants[0];
  const [selectedId, setSelectedId] = useState(defaultVariant?.id ?? "");
  const [state, formAction, pending] = useActionState(addToCartFromProduct, EMPTY_STATE);

  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];
  if (selected === undefined) {
    return null;
  }

  return (
    <div className="space-y-5">
      {variants.length > 1 && (
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Option</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const checked = variant.id === selected.id;
              return (
                <label
                  key={variant.id}
                  className={`cursor-pointer rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                    checked
                      ? "border-forest bg-forest text-surface"
                      : "border-border bg-surface text-foreground hover:border-forest/60 hover:bg-surface-subtle"
                  }`}
                >
                  <input
                    type="radio"
                    name="variantOption"
                    value={variant.id}
                    checked={checked}
                    onChange={() => {
                      setSelectedId(variant.id);
                    }}
                    className="sr-only"
                  />
                  <span>{variant.label}</span>
                  {variant.available === 0 && <span className="ml-1 text-xs opacity-80">(Out of stock)</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="space-y-1.5">
        <p className="tabular-nums text-2xl font-semibold text-foreground">{yen(selected.price)}</p>
        <p className="font-mono text-xs text-ink-muted">SKU: {selected.sku}</p>
        <p className="pt-1">
          {selected.available === 0 ? (
            <span className="brand-badge brand-badge-danger">Out of stock</span>
          ) : selected.available <= 5 ? (
            <span className="brand-badge brand-badge-amber tabular-nums">
              {String(selected.available)} available
            </span>
          ) : (
            <span className="brand-badge brand-badge-forest tabular-nums">
              {String(selected.available)} available
            </span>
          )}
        </p>
      </div>

      {canShop && (
        <form action={formAction} className="flex flex-col items-start gap-2.5">
          <input type="hidden" name="variantId" value={selected.id} />
          <button
            type="submit"
            disabled={selected.available === 0 || pending}
            className="brand-btn-primary w-full py-2.5 sm:w-auto sm:min-w-44"
          >
            Add to cart
          </button>
          {state.message !== null && (
            <p role="alert" className="brand-alert-error w-full text-sm">
              {state.message}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
