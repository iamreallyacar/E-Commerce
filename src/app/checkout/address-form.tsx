"use client";

import { useActionState, useRef, useState } from "react";
import type { AddressFieldValues } from "@/pages-support/address-entry";
import { lookupJapanesePostcode } from "@/pages-support/postcodes";
import { PREFECTURES } from "@/pages-support/prefectures";
import { continueToReview, type AddressFormState } from "./actions";

export function AddressForm({ initialValues }: { initialValues: AddressFieldValues }) {
  const initialState: AddressFormState = { values: initialValues, errors: {}, accessMessage: null };
  const [state, formAction, pending] = useActionState(continueToReview, initialState);
  const [postcodeNote, setPostcodeNote] = useState<string | null>(null);
  const prefectureRef = useRef<HTMLSelectElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);
  const streetRef = useRef<HTMLInputElement>(null);

  function handlePostcodeChange(value: string) {
    const result = lookupJapanesePostcode(value);
    if (result.status === "found") {
      if (prefectureRef.current !== null) {
        prefectureRef.current.value = result.prefecture;
      }
      if (cityRef.current !== null) {
        cityRef.current.value = result.city;
      }
      if (streetRef.current !== null) {
        streetRef.current.value = result.streetPrefix;
      }
      setPostcodeNote("Address auto-filled from postcode. You can edit any field.");
    } else if (result.status === "not_found") {
      setPostcodeNote("Postcode not found in local directory. You can still enter your address manually.");
    } else {
      setPostcodeNote(null);
    }
  }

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
          onChange={(event) => { handlePostcodeChange(event.target.value); }}
          className="rounded border border-stone-400 p-2"
        />
        {postcodeNote !== null && (
          <span role="status" className="text-sm text-stone-600">
            {postcodeNote}
          </span>
        )}
        {state.errors.postcode !== undefined && <span className="text-sm text-red-700">{state.errors.postcode}</span>}
      </label>
      <label className="flex flex-col gap-1">
        Prefecture
        <select
          ref={prefectureRef}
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
          ref={cityRef}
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
          ref={streetRef}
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
