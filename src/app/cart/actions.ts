"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  removeFromCart,
  removeFromVisitorCart,
  updateCartQuantity,
  updateVisitorCartQuantity,
  type UpdateQuantityOutcome,
  type VisitorUpdateOutcome,
} from "@/cart";
import { settings } from "@/environment";
import {
  parseVisitorCartCookie,
  serializeVisitorCartCookie,
  VISITOR_CART_COOKIE_NAME,
  visitorCartCookieOptions,
} from "@/pages-support/visitor-cart-cookie";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface UpdateLineState {
  quantity: string;
  message: string | null;
}

const INVALID_QUANTITY_MESSAGE = "Enter a whole number of at least 1.";

function parsePositiveInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1) {
    return null;
  }
  return value;
}

function refusalMessage(outcome: Exclude<UpdateQuantityOutcome | VisitorUpdateOutcome, { ok: true }>): string {
  switch (outcome.refusal) {
    case "invalid-quantity":
      return INVALID_QUANTITY_MESSAGE;
    case "only-available":
      return `Only ${String(outcome.available)} available.`;
    case "no-longer-available":
      return "This product is no longer available.";
    case "not-in-cart":
      return "This item is no longer in your cart.";
  }
}

export async function updateCartLineAction(
  productId: string,
  _previous: UpdateLineState,
  form: FormData,
): Promise<UpdateLineState> {
  const rawQuantity = form.get("quantity");
  const quantityText = typeof rawQuantity === "string" ? rawQuantity : "";
  const quantity = parsePositiveInteger(quantityText);
  if (quantity === null) {
    return { quantity: quantityText, message: INVALID_QUANTITY_MESSAGE };
  }

  const viewer = await whoIsAsking();
  if (viewer === null) {
    const cookieStore = await cookies();
    const visitorLines = parseVisitorCartCookie(cookieStore.get(VISITOR_CART_COOKIE_NAME)?.value);
    const outcome = await updateVisitorCartQuantity(visitorLines, productId, quantity);
    if (!outcome.ok) {
      return { quantity: quantityText, message: refusalMessage(outcome) };
    }
    cookieStore.set(
      VISITOR_CART_COOKIE_NAME,
      serializeVisitorCartCookie(outcome.lines),
      visitorCartCookieOptions(settings().publicAddress),
    );
    revalidatePath("/cart");
    return { quantity: String(quantity), message: null };
  }

  if (viewer.role !== "customer") {
    return { quantity: quantityText, message: "This page is for customer accounts." };
  }

  const outcome = await updateCartQuantity(viewer.id, productId, quantity);
  if (!outcome.ok) {
    return { quantity: quantityText, message: refusalMessage(outcome) };
  }
  revalidatePath("/cart");
  return { quantity: String(quantity), message: null };
}

export async function removeCartLineAction(productId: string): Promise<void> {
  const viewer = await whoIsAsking();
  if (viewer === null) {
    const cookieStore = await cookies();
    const visitorLines = parseVisitorCartCookie(cookieStore.get(VISITOR_CART_COOKIE_NAME)?.value);
    const nextLines = removeFromVisitorCart(visitorLines, productId);
    if (nextLines.length === 0) {
      cookieStore.delete(VISITOR_CART_COOKIE_NAME);
    } else {
      cookieStore.set(
        VISITOR_CART_COOKIE_NAME,
        serializeVisitorCartCookie(nextLines),
        visitorCartCookieOptions(settings().publicAddress),
      );
    }
    revalidatePath("/cart");
    return;
  }

  if (viewer.role !== "customer") {
    return;
  }

  await removeFromCart(viewer.id, productId);
  revalidatePath("/cart");
}
