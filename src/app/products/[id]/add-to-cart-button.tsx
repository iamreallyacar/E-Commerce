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
    <div className="mt-4 space-y-4">
      {variants.length > 1 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-stone-700">Option</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const checked = variant.id === selected.id;
              return (
                <label
                  key={variant.id}
                  className={`cursor-pointer rounded border px-3 py-1.5 text-sm ${
                    checked
                      ? "border-stone-800 bg-stone-800 text-white"
                      : "border-stone-300 bg-white text-stone-800 hover:border-stone-500"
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

      <div>
        <p className="text-xl font-medium">{yen(selected.price)}</p>
        <p className="text-sm text-stone-600">SKU: {selected.sku}</p>
        <p className="text-stone-600">
          {selected.available === 0 ? "Out of stock" : `${String(selected.available)} available`}
        </p>
      </div>

      {canShop && (
        <form action={formAction} className="flex flex-col items-start gap-2">
          <input type="hidden" name="variantId" value={selected.id} />
          <button
            type="submit"
            disabled={selected.available === 0 || pending}
            className="rounded bg-stone-800 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add to cart
          </button>
          {state.message !== null && (
            <p role="alert" className="text-red-700">
              {state.message}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
