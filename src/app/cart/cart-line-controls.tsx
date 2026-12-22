"use client";

import { useActionState } from "react";
import { removeCartLineAction, updateCartLineAction, type UpdateLineState } from "./actions";

interface CartLineControlsProps {
  variantId: string;
  label: string;
  quantity: number;
}

export function CartLineControls({ variantId, label, quantity }: CartLineControlsProps) {
  const initialState: UpdateLineState = { quantity: String(quantity), message: null };
  const [state, updateAction, updatePending] = useActionState(
    updateCartLineAction.bind(null, variantId),
    initialState,
  );

  return (
    <div className="mt-2.5 flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <form action={updateAction} className="flex items-center gap-2">
          <label className="text-sm text-ink-muted">
            <span className="sr-only">Quantity for {label}</span>
            <input
              type="text"
              inputMode="numeric"
              name="quantity"
              defaultValue={state.quantity}
              key={state.quantity}
              aria-label={`Quantity for ${label}`}
              className="brand-input w-16 py-1 text-center text-sm tabular-nums"
            />
          </label>
          <button
            type="submit"
            disabled={updatePending}
            className="brand-btn-secondary px-3 py-1 text-sm"
          >
            Update
          </button>
        </form>
        <form action={removeCartLineAction.bind(null, variantId)}>
          <button type="submit" className="brand-btn-danger px-3 py-1 text-sm">
            Remove
          </button>
        </form>
      </div>
      {state.message !== null && (
        <p role="alert" className="text-sm font-medium text-danger">
          {state.message}
        </p>
      )}
    </div>
  );
}
