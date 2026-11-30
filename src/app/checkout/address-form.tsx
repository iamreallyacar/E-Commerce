"use client";

import { useActionState } from "react";
import type { AddressFieldValues } from "@/pages-support/address-entry";
import { PREFECTURES } from "@/pages-support/prefectures";
import { continueToReview, type AddressFormState } from "./actions";

export function AddressForm({ initialValues }: { initialValues: AddressFieldValues }) {
  const initialState: AddressFormState = { values: initialValues, errors: {}, accessMessage: null };
  const [state, formAction, pending] = useActionState(continueToReview, initialState);

  return (
    <form action={formAction} noValidate className="flex max-w-md flex-col gap-4">
      {state.accessMessage !== null && <p className="text-red-700">{state.accessMessage}</p>}
      <label className="flex flex-col gap-1">
        Postcode
        <input
          name="postcode"
          type="text"
          autoComplete="postal-code"
          defaultValue={state.values.postcode}
          className="rounded border border-stone-400 p-2"
        />
        {state.errors.postcode !== undefined && <span className="text-sm text-red-700">{state.errors.postcode}</span>}
      </label>
      <label className="flex flex-col gap-1">
        Prefecture
        <select
          key={state.values.prefecture}
          name="prefecture"
          defaultValue={state.values.prefecture}
          className="rounded border border-stone-400 p-2"
        >
          <option value="">Choose a prefecture</option>
          {PREFECTURES.map((prefecture) => (
            <option key={prefecture} value={prefecture}>
              {prefecture}
            </option>
          ))}
        </select>
        {state.errors.prefecture !== undefined && (
          <span className="text-sm text-red-700">{state.errors.prefecture}</span>
        )}
      </label>
      <label className="flex flex-col gap-1">
        City
        <input
          name="city"
          type="text"
          autoComplete="address-level2"
          defaultValue={state.values.city}
          className="rounded border border-stone-400 p-2"
        />
        {state.errors.city !== undefined && <span className="text-sm text-red-700">{state.errors.city}</span>}
      </label>
      <label className="flex flex-col gap-1">
        Street address
        <input
          name="street"
          type="text"
          autoComplete="street-address"
          defaultValue={state.values.street}
          className="rounded border border-stone-400 p-2"
        />
        {state.errors.street !== undefined && <span className="text-sm text-red-700">{state.errors.street}</span>}
      </label>
      <label className="flex flex-col gap-1">
        Building and room
        <input
          name="building"
          type="text"
          defaultValue={state.values.building}
          className="rounded border border-stone-400 p-2"
        />
        {state.errors.building !== undefined && <span className="text-sm text-red-700">{state.errors.building}</span>}
      </label>
      <button type="submit" disabled={pending} className="rounded bg-stone-800 px-4 py-2 text-white disabled:opacity-60">
        Continue
      </button>
    </form>
  );
}
