"use client";

import { useActionState } from "react";
import { removeCartLineAction, updateCartLineAction, type UpdateLineState } from "./actions";

interface CartLineControlsProps {
  productId: string;
  productName: string;
  quantity: number;
}

export function CartLineControls({ productId, productName, quantity }: CartLineControlsProps) {
  const initialState: UpdateLineState = { quantity: String(quantity), message: null };
  const [state, updateAction, updatePending] = useActionState(
    updateCartLineAction.bind(null, productId),
    initialState,
  );
  const label = productName || productId;

  return (
    <div className="mt-2 flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <form action={updateAction} className="flex items-center gap-2">
          <label className="text-sm text-stone-700">
            <span className="sr-only">Quantity for {label}</span>
            <input
              type="text"
              inputMode="numeric"
              name="quantity"
              defaultValue={state.quantity}
              key={state.quantity}
              aria-label={`Quantity for ${label}`}
              className="w-16 rounded border border-stone-400 px-2 py-1 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={updatePending}
            className="rounded border border-stone-400 px-2.5 py-1 text-sm hover:bg-stone-100 disabled:opacity-50"
          >
            Update
          </button>
        </form>
        <form action={removeCartLineAction.bind(null, productId)}>
          <button
            type="submit"
            className="rounded border border-stone-300 px-2.5 py-1 text-sm text-stone-700 hover:bg-stone-100"
          >
            Remove
          </button>
        </form>
      </div>
      {state.message !== null && (
        <p role="alert" className="text-sm text-red-700">
          {state.message}
        </p>
      )}
    </div>
  );
}
