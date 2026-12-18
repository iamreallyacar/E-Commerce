import { productsForCart } from "@/catalogue";
import { database } from "@/environment";
import { availableToCustomer } from "@/stock";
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
    if (line.productId.trim() === "" || !Number.isInteger(line.quantity) || line.quantity < 1) {
      continue;
    }
    merged.set(line.productId, (merged.get(line.productId) ?? 0) + line.quantity);
  }
  return [...merged.entries()].map(([productId, quantity]) => ({ productId, quantity }));
}

export async function visitorCart(lines: CartLineInput[]): Promise<CheckedCart> {
  const normalized = normalizeVisitorLines(lines);
  if (normalized.length === 0) {
    return { lines: [], subtotal: 0, canCheckOut: false };
  }
  const db = database();
  const productIds = normalized.map((line) => line.productId);
  const [products, available] = await Promise.all([
    productsForCart(db, productIds),
    availableToCustomer(db, productIds, null, { lock: false }),
  ]);
  return checkCart(normalized, products, available);
}

export async function addToVisitorCart(
  lines: CartLineInput[],
  productId: string,
  quantity: number,
): Promise<VisitorAddOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error(`Invalid cart quantity: ${String(quantity)}`);
  }
  const normalized = normalizeVisitorLines(lines);
  const db = database();
  const [productsMap, availableMap] = await Promise.all([
    productsForCart(db, [productId]),
    availableToCustomer(db, [productId], null, { lock: false }),
  ]);
  const product = productsMap.get(productId);
  if (product === undefined) {
    throw new Error(`Missing product details for ${productId}`);
  }
  if (!product.exists || !product.onSale) {
    return { ok: false, refusal: "no-longer-available" };
  }
  const available = availableMap.get(productId);
  if (available === undefined) {
    throw new Error(`Missing available count for ${productId}`);
  }

  const existing = normalized.find((line) => line.productId === productId);
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (nextQuantity > available) {
    return { ok: false, refusal: "only-available", available };
  }

  const nextLines =
    existing === undefined
      ? [...normalized, { productId, quantity: nextQuantity }]
      : normalized.map((line) => (line.productId === productId ? { ...line, quantity: nextQuantity } : line));

  return { ok: true, lines: nextLines, cart: await visitorCart(nextLines) };
}

export async function updateVisitorCartQuantity(
  lines: CartLineInput[],
  productId: string,
  quantity: number,
): Promise<VisitorUpdateOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, refusal: "invalid-quantity" };
  }
  const normalized = normalizeVisitorLines(lines);
  const existing = normalized.find((line) => line.productId === productId);
  if (existing === undefined) {
    return { ok: false, refusal: "not-in-cart" };
  }

  const db = database();
  const [productsMap, availableMap] = await Promise.all([
    productsForCart(db, [productId]),
    availableToCustomer(db, [productId], null, { lock: false }),
  ]);
  const product = productsMap.get(productId);
  if (product === undefined) {
    throw new Error(`Missing product details for ${productId}`);
  }
  if (!product.exists || !product.onSale) {
    return { ok: false, refusal: "no-longer-available" };
  }
  const available = availableMap.get(productId);
  if (available === undefined) {
    throw new Error(`Missing available count for ${productId}`);
  }
  if (quantity > available) {
    return { ok: false, refusal: "only-available", available };
  }

  const nextLines = normalized.map((line) => (line.productId === productId ? { ...line, quantity } : line));
  return { ok: true, lines: nextLines, cart: await visitorCart(nextLines) };
}

export function removeFromVisitorCart(lines: CartLineInput[], productId: string): CartLineInput[] {
  return normalizeVisitorLines(lines).filter((line) => line.productId !== productId);
}
