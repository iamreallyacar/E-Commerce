"use client";

import { useActionState } from "react";
import type { ShippingAddress } from "@/orders";
import { payFromReview, type PayFormState } from "./actions";

const INITIAL_STATE: PayFormState = { message: null };

export function PayForm({ address }: { address: ShippingAddress }) {
  const [state, formAction, pending] = useActionState(payFromReview, INITIAL_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="postcode" value={address.postcode} />
      <input type="hidden" name="prefecture" value={address.prefecture} />
      <input type="hidden" name="city" value={address.city} />
      <input type="hidden" name="street" value={address.street} />
      <input type="hidden" name="building" value={address.building ?? ""} />
      {state.message !== null && <p className="text-red-700">{state.message}</p>}
      <button type="submit" disabled={pending} className="rounded bg-stone-800 px-4 py-2 text-white disabled:opacity-60">
        Pay
      </button>
    </form>
  );
}
