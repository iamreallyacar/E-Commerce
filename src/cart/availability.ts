import { variantsForCart } from "@/catalogue";
import type { DatabaseClient } from "@/environment";
import { availableToCustomer } from "@/stock";

export type VariantAvailabilityCheck =
  | { ok: true; available: number }
  | { ok: false; refusal: "no-longer-available" };

export async function checkVariantForCart(
  db: DatabaseClient,
  variantId: string,
  customerId: string | null,
  lock: boolean,
): Promise<VariantAvailabilityCheck> {
  const availableMap = await availableToCustomer(db, [variantId], customerId, { lock });
  const variantsMap = await variantsForCart(db, [variantId]);
  const variant = variantsMap.get(variantId);
  if (variant === undefined) {
    throw new Error(`Missing variant details for ${variantId}`);
  }
  if (!variant.exists || !variant.onSale) {
    return { ok: false, refusal: "no-longer-available" };
  }
  const available = availableMap.get(variantId);
  if (available === undefined) {
    throw new Error(`Missing available count for ${variantId}`);
  }
  return { ok: true, available };
}
