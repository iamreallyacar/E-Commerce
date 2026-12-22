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
        <button type="submit" disabled={pending} className="brand-btn-danger">
          {pending ? "Cancelling…" : "Cancel order & refund"}
        </button>
      </form>
      {state.error !== null && (
        <p role="alert" className="text-sm font-medium text-danger">
          {state.error}
        </p>
      )}
    </div>
  );
}
