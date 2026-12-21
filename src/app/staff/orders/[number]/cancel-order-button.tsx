"use client";

import { useActionState } from "react";
import { cancelStaffOrderAction, type StaffCancelOrderState } from "./actions";

const INITIAL_STATE: StaffCancelOrderState = { error: null };

export function CancelStaffOrderButton({ orderNumber }: { orderNumber: string }) {
  const [state, formAction, pending] = useActionState(cancelStaffOrderAction, INITIAL_STATE);

  return (
    <div className="flex flex-col items-end gap-2">
      <form action={formAction}>
        <input type="hidden" name="orderNumber" value={orderNumber} />
        <button
          type="submit"
          disabled={pending}
          className="rounded border border-red-700 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          {pending ? "Refunding…" : "Cancel & refund"}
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
