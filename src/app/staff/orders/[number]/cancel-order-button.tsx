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
        <button type="submit" disabled={pending} className="brand-btn-danger">
          {pending ? "Refunding…" : "Cancel & refund"}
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
