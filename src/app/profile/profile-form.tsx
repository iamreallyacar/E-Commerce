"use client";

import { useActionState, useRef, useState } from "react";
import { lookupJapanesePostcode } from "@/pages-support/postcodes";
import { PREFECTURES } from "@/pages-support/prefectures";
import { saveProfileFromForm, type ProfileFormState } from "./actions";

export function ProfileForm({ email, initialState }: { email: string; initialState: ProfileFormState }) {
  const [state, formAction, pending] = useActionState(saveProfileFromForm, initialState);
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
    <div className="flex max-w-md flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-stone-600">Email</p>
        <p>{email}</p>
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-sm text-stone-600">Saved shipping address</p>
        <p>{state.savedAddressText ?? "No address saved yet."}</p>
      </div>

      <form action={formAction} noValidate className="flex flex-col gap-4">
        {state.saved && (
          <p role="status" className="text-green-700">
            Profile saved.
          </p>
        )}

        <label className="flex flex-col gap-1">
          Name
          <input
            name="name"
            type="text"
            autoComplete="name"
            defaultValue={state.name}
            key={`name-${state.name}`}
            className="rounded border border-stone-400 p-2"
          />
          {state.nameError !== null && (
            <span role="alert" className="text-sm text-red-700">
              {state.nameError}
            </span>
          )}
        </label>

        <fieldset className="flex flex-col gap-4 border-t border-stone-300 pt-4">
          <legend className="font-medium">Shipping address (optional)</legend>

          <label className="flex flex-col gap-1">
            Postcode
            <input
              name="postcode"
              type="text"
              autoComplete="postal-code"
              defaultValue={state.address.postcode}
              key={`postcode-${state.address.postcode}`}
              onChange={(event) => { handlePostcodeChange(event.target.value); }}
              className="rounded border border-stone-400 p-2"
            />
            {postcodeNote !== null && (
              <span role="status" className="text-sm text-stone-600">
                {postcodeNote}
              </span>
            )}
            {state.addressErrors.postcode !== undefined && (
              <span role="alert" className="text-sm text-red-700">
                {state.addressErrors.postcode}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1">
            Prefecture
            <select
              ref={prefectureRef}
              name="prefecture"
              defaultValue={state.address.prefecture}
              key={`prefecture-${state.address.prefecture}`}
              className="rounded border border-stone-400 bg-white p-2"
            >
              <option value="">Choose a prefecture</option>
              {PREFECTURES.map((prefecture) => (
                <option key={prefecture} value={prefecture}>
                  {prefecture}
                </option>
              ))}
            </select>
            {state.addressErrors.prefecture !== undefined && (
              <span role="alert" className="text-sm text-red-700">
                {state.addressErrors.prefecture}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1">
            City
            <input
              ref={cityRef}
              name="city"
              type="text"
              autoComplete="address-level2"
              defaultValue={state.address.city}
              key={`city-${state.address.city}`}
              className="rounded border border-stone-400 p-2"
            />
            {state.addressErrors.city !== undefined && (
              <span role="alert" className="text-sm text-red-700">
                {state.addressErrors.city}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1">
            Street address
            <input
              ref={streetRef}
              name="street"
              type="text"
              autoComplete="street-address"
              defaultValue={state.address.street}
              key={`street-${state.address.street}`}
              className="rounded border border-stone-400 p-2"
            />
            {state.addressErrors.street !== undefined && (
              <span role="alert" className="text-sm text-red-700">
                {state.addressErrors.street}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1">
            Building / room (optional)
            <input
              name="building"
              type="text"
              defaultValue={state.address.building}
              key={`building-${state.address.building}`}
              className="rounded border border-stone-400 p-2"
            />
            {state.addressErrors.building !== undefined && (
              <span role="alert" className="text-sm text-red-700">
                {state.addressErrors.building}
              </span>
            )}
          </label>
        </fieldset>

        <button type="submit" disabled={pending} className="rounded bg-stone-800 p-2 text-white disabled:opacity-60">
          Save
        </button>
      </form>
    </div>
  );
}
