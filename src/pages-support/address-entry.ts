import { z } from "zod";
import type { ShippingAddress } from "@/orders";
import { PREFECTURES } from "./prefectures";

export type AddressField = "postcode" | "prefecture" | "city" | "street" | "building";
export type AddressFieldValues = Record<AddressField, string>;
export type AddressFieldErrors = Partial<Record<AddressField, string>>;
export type ParseAddressOutcome =
  | { ok: true; address: ShippingAddress }
  | { ok: false; values: AddressFieldValues; errors: AddressFieldErrors };

const PREFECTURE_SET = new Set(PREFECTURES);
const POSTCODE_PATTERN = /^(\d{3})-?(\d{4})$/;

const addressSchema = z.object({
  postcode: z
    .string()
    .min(1, "Enter a postcode.")
    .regex(POSTCODE_PATTERN, "A postcode has 7 digits, like 401-0301.")
    .transform((value) => {
      const match = POSTCODE_PATTERN.exec(value);
      return match === null ? value : `${match[1] ?? ""}-${match[2] ?? ""}`;
    }),
  prefecture: z.string().refine((value) => PREFECTURE_SET.has(value), "Choose a prefecture."),
  city: z.string().min(1, "Enter a city.").max(100, "City can be at most 100 characters."),
  street: z.string().min(1, "Enter a street address.").max(100, "Street address can be at most 100 characters."),
  building: z
    .string()
    .max(100, "Building and room can be at most 100 characters.")
    .transform((value) => (value.length === 0 ? null : value)),
});

function trimmedText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Validates and normalizes a shipping address entry against SYS-40 and SYS-41. */
export function parseAddress(raw: Partial<Record<AddressField, unknown>>): ParseAddressOutcome {
  const values: AddressFieldValues = {
    postcode: trimmedText(raw.postcode),
    prefecture: trimmedText(raw.prefecture),
    city: trimmedText(raw.city),
    street: trimmedText(raw.street),
    building: trimmedText(raw.building),
  };

  const parsed = addressSchema.safeParse(values);
  if (parsed.success) {
    return { ok: true, address: parsed.data };
  }

  const errors: AddressFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (
      (field === "postcode" ||
        field === "prefecture" ||
        field === "city" ||
        field === "street" ||
        field === "building") &&
      errors[field] === undefined
    ) {
      errors[field] = issue.message;
    }
  }
  return { ok: false, values, errors };
}
