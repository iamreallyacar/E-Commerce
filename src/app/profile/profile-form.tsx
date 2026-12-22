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
      <div className="brand-panel space-y-3 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Email</p>
          <p className="mt-0.5 text-sm font-medium text-foreground">{email}</p>
        </div>
        <div className="border-t border-border pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Saved shipping address
          </p>
          <p className="mt-0.5 text-sm text-foreground">
            {state.savedAddressText ?? "No address saved yet."}
          </p>
        </div>
      </div>

      <form action={formAction} noValidate className="flex flex-col gap-4">
        {state.saved && (
          <p role="status" className="brand-alert-success text-sm">
            Profile saved.
          </p>
        )}

        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Name
          <input
            name="name"
            type="text"
            autoComplete="name"
            defaultValue={state.name}
            key={`name-${state.name}`}
            className="brand-input"
          />
          {state.nameError !== null && (
            <span role="alert" className="text-xs font-medium text-danger">
              {state.nameError}
            </span>
          )}
        </label>

        <fieldset className="flex flex-col gap-4 border-t border-border-subtle pt-5">
          <legend className="text-sm font-semibold text-foreground">Shipping address (optional)</legend>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Postcode
            <input
              name="postcode"
              type="text"
              autoComplete="postal-code"
              defaultValue={state.address.postcode}
              key={`postcode-${state.address.postcode}`}
              onChange={(event) => {
                handlePostcodeChange(event.target.value);
              }}
              className="brand-input"
            />
            {postcodeNote !== null && (
              <span role="status" className="text-xs font-normal text-ink-muted">
                {postcodeNote}
              </span>
            )}
            {state.addressErrors.postcode !== undefined && (
              <span role="alert" className="text-xs font-medium text-danger">
                {state.addressErrors.postcode}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Prefecture
            <select
              ref={prefectureRef}
              name="prefecture"
              defaultValue={state.address.prefecture}
              key={`prefecture-${state.address.prefecture}`}
              className="brand-input"
            >
              <option value="">Choose a prefecture</option>
              {PREFECTURES.map((prefecture) => (
                <option key={prefecture} value={prefecture}>
                  {prefecture}
                </option>
              ))}
            </select>
            {state.addressErrors.prefecture !== undefined && (
              <span role="alert" className="text-xs font-medium text-danger">
                {state.addressErrors.prefecture}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            City
            <input
              ref={cityRef}
              name="city"
              type="text"
              autoComplete="address-level2"
              defaultValue={state.address.city}
              key={`city-${state.address.city}`}
              className="brand-input"
            />
            {state.addressErrors.city !== undefined && (
              <span role="alert" className="text-xs font-medium text-danger">
                {state.addressErrors.city}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Street address
            <input
              ref={streetRef}
              name="street"
              type="text"
              autoComplete="street-address"
              defaultValue={state.address.street}
              key={`street-${state.address.street}`}
              className="brand-input"
            />
            {state.addressErrors.street !== undefined && (
              <span role="alert" className="text-xs font-medium text-danger">
                {state.addressErrors.street}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Building / room (optional)
            <input
              name="building"
              type="text"
              defaultValue={state.address.building}
              key={`building-${state.address.building}`}
              className="brand-input"
            />
            {state.addressErrors.building !== undefined && (
              <span role="alert" className="text-xs font-medium text-danger">
                {state.addressErrors.building}
              </span>
            )}
          </label>
        </fieldset>

        <div className="pt-2">
          <button type="submit" disabled={pending} className="brand-btn-primary px-6 py-2.5">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
