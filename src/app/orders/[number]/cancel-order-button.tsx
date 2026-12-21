"use client";

import { useActionState } from "react";
import { cancelCustomerOrderAction, type CancelOrderFormState } from "./actions";

const INITIAL_STATE: CancelOrderFormState = { error: null };

export function CancelCustomerOrderButton({ orderNumber }: { orderNumber: string }) {
  const [state, formAction, pending] = useActionState(cancelCustomerOrderAction, INITIAL_STATE);

  return (
    <div className="flex flex-col gap-2">
      <form action={formAction}>
        <input type="hidden" name="orderNumber" value={orderNumber} />
        <button
          type="submit"
          disabled={pending}
          className="rounded border border-red-700 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          {pending ? "Cancelling…" : "Cancel order & refund"}
        </button>
      </form>
      {state.error !== null && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </div>
  );
}
