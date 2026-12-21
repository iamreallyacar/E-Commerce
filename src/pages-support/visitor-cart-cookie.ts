import type { CartLineInput } from "@/cart";

export const VISITOR_CART_COOKIE_NAME = "hcs_visitor_cart";
const VISITOR_CART_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const MAX_CART_QUANTITY = 2_147_483_647;

export interface VisitorCartCookieOptions {
  httpOnly: true;
  sameSite: "lax";
  path: "/";
  secure: boolean;
  maxAge: number;
}

export function visitorCartCookieOptions(publicAddress: string): VisitorCartCookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: publicAddress.startsWith("https://"),
    maxAge: VISITOR_CART_MAX_AGE_SECONDS,
  };
}

export function parseVisitorCartCookie(raw: string | undefined): CartLineInput[] {
  if (raw === undefined || raw.trim() === "") {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const merged = new Map<string, number>();
    for (const item of parsed) {
      if (typeof item !== "object" || item === null) {
        continue;
      }
      const record = item as Record<string, unknown>;
      const variantId = record.variantId;
      const quantity = record.quantity;
      if (typeof variantId !== "string" || variantId.trim() === "") {
        continue;
      }
      if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY) {
        continue;
      }
      merged.set(variantId, Math.min(MAX_CART_QUANTITY, (merged.get(variantId) ?? 0) + quantity));
    }
    return [...merged.entries()].map(([variantId, quantity]) => ({ variantId, quantity }));
  } catch {
    return [];
  }
}

export function serializeVisitorCartCookie(lines: CartLineInput[]): string {
  const safe = lines
    .filter((line) => line.variantId.trim() !== "" && Number.isInteger(line.quantity) && line.quantity >= 1)
    .map((line) => ({ variantId: line.variantId, quantity: line.quantity }));
  return JSON.stringify(safe);
}
