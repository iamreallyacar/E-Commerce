import type { SavedAddress } from "@/accounts";
import type { ShippingAddress } from "@/orders";

const YEN_FORMAT = new Intl.NumberFormat("en-US", { style: "currency", currency: "JPY" });

export function yen(amount: number): string {
  return YEN_FORMAT.format(amount);
}

export function shownAddress(address: ShippingAddress | SavedAddress): string {
  const parts = [`〒${address.postcode}`, address.prefecture, address.city, address.street];
  if (address.building !== null && address.building.length > 0) {
    parts.push(address.building);
  }
  return parts.join(", ");
}
