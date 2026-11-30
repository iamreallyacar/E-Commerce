"use server";

import { redirect } from "next/navigation";
import {
  parseAddress,
  type AddressFieldErrors,
  type AddressFieldValues,
} from "@/pages-support/address-entry";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface AddressFormState {
  values: AddressFieldValues;
  errors: AddressFieldErrors;
  accessMessage: string | null;
}

function rawValues(form: FormData): AddressFieldValues {
  const text = (field: string): string => {
    const value = form.get(field);
    return typeof value === "string" ? value : "";
  };
  return {
    postcode: text("postcode"),
    prefecture: text("prefecture"),
    city: text("city"),
    street: text("street"),
    building: text("building"),
  };
}

export async function continueToReview(_previous: AddressFormState, form: FormData): Promise<AddressFormState> {
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Fcheckout");
  }
  const values = rawValues(form);
  if (viewer.role !== "customer") {
    return { values, errors: {}, accessMessage: "This page is for customer accounts." };
  }

  const parsed = parseAddress(values);
  if (!parsed.ok) {
    return { values: parsed.values, errors: parsed.errors, accessMessage: null };
  }

  const params = new URLSearchParams({
    postcode: parsed.address.postcode,
    prefecture: parsed.address.prefecture,
    city: parsed.address.city,
    street: parsed.address.street,
  });
  if (parsed.address.building !== null) {
    params.set("building", parsed.address.building);
  }
  redirect(`/checkout/review?${params.toString()}`);
}
