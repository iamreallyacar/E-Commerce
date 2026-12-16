"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { updateProfile, type SavedAddress } from "@/accounts";
import { parseAddress, type AddressFieldErrors, type AddressFieldValues } from "@/pages-support/address-entry";
import { shownAddress } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface ProfileFormState {
  name: string;
  address: AddressFieldValues;
  savedAddressText: string | null;
  nameError: string | null;
  addressErrors: AddressFieldErrors;
  saved: boolean;
}

export async function saveProfileFromForm(_previous: ProfileFormState, form: FormData): Promise<ProfileFormState> {
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Fprofile");
  }
  if (viewer.role !== "customer") {
    redirect("/");
  }

  const name = textFrom(form, "name");
  const rawAddress: AddressFieldValues = {
    postcode: textFrom(form, "postcode"),
    prefecture: textFrom(form, "prefecture"),
    city: textFrom(form, "city"),
    street: textFrom(form, "street"),
    building: textFrom(form, "building"),
  };
  const currentSavedText = viewer.savedAddress === null ? null : shownAddress(viewer.savedAddress);

  const trimmedName = name.trim();
  const hasAnyAddress =
    rawAddress.postcode.trim() !== "" ||
    rawAddress.prefecture.trim() !== "" ||
    rawAddress.city.trim() !== "" ||
    rawAddress.street.trim() !== "" ||
    rawAddress.building.trim() !== "";

  let nextSavedAddress: SavedAddress | null = null;
  let addressErrors: AddressFieldErrors = {};
  let addressValues = rawAddress;

  if (hasAnyAddress) {
    const parsed = parseAddress(rawAddress);
    if (!parsed.ok) {
      addressErrors = parsed.errors;
      addressValues = parsed.values;
    } else {
      nextSavedAddress = parsed.address;
    }
  }

  const nameError = trimmedName === "" ? "Enter your name." : null;
  if (nameError !== null || Object.keys(addressErrors).length > 0) {
    return {
      name,
      address: addressValues,
      savedAddressText: currentSavedText,
      nameError,
      addressErrors,
      saved: false,
    };
  }

  const outcome = await updateProfile(viewer.id, trimmedName, nextSavedAddress);
  if (!outcome.ok) {
    return {
      name,
      address: addressValues,
      savedAddressText: currentSavedText,
      nameError: outcome.refusal === "name-missing" ? "Enter your name." : "Could not save profile.",
      addressErrors: {},
      saved: false,
    };
  }

  revalidatePath("/profile");
  const updated = outcome.account;
  return {
    name: updated.name,
    address: {
      postcode: updated.savedAddress?.postcode ?? "",
      prefecture: updated.savedAddress?.prefecture ?? "",
      city: updated.savedAddress?.city ?? "",
      street: updated.savedAddress?.street ?? "",
      building: updated.savedAddress?.building ?? "",
    },
    savedAddressText: updated.savedAddress === null ? null : shownAddress(updated.savedAddress),
    nameError: null,
    addressErrors: {},
    saved: true,
  };
}

function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}
