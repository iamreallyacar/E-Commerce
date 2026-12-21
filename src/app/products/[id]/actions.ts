"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { addToCart, addToVisitorCart } from "@/cart";
import { settings } from "@/environment";
import {
  parseVisitorCartCookie,
  serializeVisitorCartCookie,
  VISITOR_CART_COOKIE_NAME,
  visitorCartCookieOptions,
} from "@/pages-support/visitor-cart-cookie";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface AddToCartState {
  message: string | null;
}

export async function addToCartFromProduct(
  _previous: AddToCartState,
  form: FormData,
): Promise<AddToCartState> {
  const rawVariantId = form.get("variantId");
  const variantId = typeof rawVariantId === "string" ? rawVariantId.trim() : "";
  if (variantId === "") {
    return { message: "Choose a variant." };
  }

  const viewer = await whoIsAsking();
  if (viewer === null) {
    const cookieStore = await cookies();
    const visitorLines = parseVisitorCartCookie(cookieStore.get(VISITOR_CART_COOKIE_NAME)?.value);
    const outcome = await addToVisitorCart(visitorLines, variantId, 1);
    if (outcome.ok) {
      cookieStore.set(
        VISITOR_CART_COOKIE_NAME,
        serializeVisitorCartCookie(outcome.lines),
        visitorCartCookieOptions(settings().publicAddress),
      );
      redirect("/cart");
    }
    if (outcome.refusal === "only-available") {
      return { message: `Only ${String(outcome.available)} available.` };
    }
    return { message: "This product is no longer available." };
  }
  if (viewer.role !== "customer") {
    return { message: "This page is for customer accounts." };
  }
  const outcome = await addToCart(viewer.id, variantId, 1);
  if (outcome.ok) {
    redirect("/cart");
  }
  if (outcome.refusal === "only-available") {
    return { message: `Only ${String(outcome.available)} available.` };
  }
  return { message: "This product is no longer available." };
}
