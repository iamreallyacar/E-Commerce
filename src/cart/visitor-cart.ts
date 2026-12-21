import { variantsForCart } from "@/catalogue";
import { database } from "@/environment";
import { availableToCustomer } from "@/stock";
import { checkVariantForCart } from "./availability";
import { checkCart, type CheckedCart } from "./checking";
import type { CartLineInput } from "./customer-cart";

export type VisitorAddOutcome =
  | { ok: true; lines: CartLineInput[]; cart: CheckedCart }
  | { ok: false; refusal: "only-available"; available: number }
  | { ok: false; refusal: "no-longer-available" };

export type VisitorUpdateOutcome =
  | { ok: true; lines: CartLineInput[]; cart: CheckedCart }
  | { ok: false; refusal: "invalid-quantity" }
  | { ok: false; refusal: "only-available"; available: number }
  | { ok: false; refusal: "no-longer-available" }
  | { ok: false; refusal: "not-in-cart" };

export function normalizeVisitorLines(lines: CartLineInput[]): CartLineInput[] {
  const merged = new Map<string, number>();
  for (const line of lines) {
    if (line.variantId.trim() === "" || !Number.isInteger(line.quantity) || line.quantity < 1) {
      continue;
    }
    merged.set(line.variantId, (merged.get(line.variantId) ?? 0) + line.quantity);
  }
  return [...merged.entries()].map(([variantId, quantity]) => ({ variantId, quantity }));
}

export async function visitorCart(lines: CartLineInput[]): Promise<CheckedCart> {
  const normalized = normalizeVisitorLines(lines);
  if (normalized.length === 0) {
    return { lines: [], subtotal: 0, canCheckOut: false };
  }
  const db = database();
  const variantIds = normalized.map((line) => line.variantId);
  const [variants, available] = await Promise.all([
    variantsForCart(db, variantIds),
    availableToCustomer(db, variantIds, null, { lock: false }),
  ]);
  return checkCart(normalized, variants, available);
}

export async function addToVisitorCart(
  lines: CartLineInput[],
  variantId: string,
  quantity: number,
): Promise<VisitorAddOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error(`Invalid cart quantity: ${String(quantity)}`);
  }
  const normalized = normalizeVisitorLines(lines);
  const check = await checkVariantForCart(database(), variantId, null, false);
  if (!check.ok) {
    return check;
  }
  const { available } = check;

  const existing = normalized.find((line) => line.variantId === variantId);
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (nextQuantity > available) {
    return { ok: false, refusal: "only-available", available };
  }

  const nextLines =
    existing === undefined
      ? [...normalized, { variantId, quantity: nextQuantity }]
      : normalized.map((line) => (line.variantId === variantId ? { ...line, quantity: nextQuantity } : line));

  return { ok: true, lines: nextLines, cart: await visitorCart(nextLines) };
}

export async function updateVisitorCartQuantity(
  lines: CartLineInput[],
  variantId: string,
  quantity: number,
): Promise<VisitorUpdateOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, refusal: "invalid-quantity" };
  }
  const normalized = normalizeVisitorLines(lines);
  const existing = normalized.find((line) => line.variantId === variantId);
  if (existing === undefined) {
    return { ok: false, refusal: "not-in-cart" };
  }

  const check = await checkVariantForCart(database(), variantId, null, false);
  if (!check.ok) {
    return check;
  }
  const { available } = check;
  if (quantity > available) {
    return { ok: false, refusal: "only-available", available };
  }

  const nextLines = normalized.map((line) => (line.variantId === variantId ? { ...line, quantity } : line));
  return { ok: true, lines: nextLines, cart: await visitorCart(nextLines) };
}

export function removeFromVisitorCart(lines: CartLineInput[], variantId: string): CartLineInput[] {
  return normalizeVisitorLines(lines).filter((line) => line.variantId !== variantId);
}
