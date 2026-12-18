"use client";

import { useActionState } from "react";
import { addToCartFromProduct, type AddToCartState } from "./actions";

const EMPTY_STATE: AddToCartState = { message: null };

export function AddToCartButton({ productId, disabled = false }: { productId: string; disabled?: boolean }) {
  const [state, formAction, pending] = useActionState(addToCartFromProduct.bind(null, productId), EMPTY_STATE);
  return (
    <form action={formAction} className="mt-4 flex flex-col items-start gap-2">
      <button
        type="submit"
        disabled={disabled || pending}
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
  );
}
