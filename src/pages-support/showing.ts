import type { SavedAddress } from "@/accounts";
import type { ShippingAddress } from "@/orders";

// en-US, because ja-JP writes the fullwidth ￥ rather than the ¥ (U+00A5) the store shows.
const YEN_FORMAT = new Intl.NumberFormat("en-US", { style: "currency", currency: "JPY" });

/** A whole-yen amount as the store shows it, such as ¥2,400. */
export function yen(amount: number): string {
  return YEN_FORMAT.format(amount);
}

/** A shipping or saved address in SYS-52's form. */
export function shownAddress(address: ShippingAddress | SavedAddress): string {
  const parts = [`〒${address.postcode}`, address.prefecture, address.city, address.street];
  if (address.building !== null && address.building.length > 0) {
    parts.push(address.building);
  }
  return parts.join(", ");
}
