"use server";

import { redirect } from "next/navigation";
import { addToCart } from "@/cart";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface AddToCartState {
  message: string | null;
}

/** Adds 1 of the product to the logged-in customer's cart and opens /cart, or returns a refusal message. */
export async function addToCartFromProduct(productId: string): Promise<AddToCartState> {
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login");
  }
  if (viewer.role !== "customer") {
    return { message: "This page is for customer accounts." };
  }
  const outcome = await addToCart(viewer.id, productId, 1);
  if (outcome.ok) {
    redirect("/cart");
  }
  if (outcome.refusal === "only-available") {
    return { message: `Only ${String(outcome.available)} available.` };
  }
  return { message: "This product is no longer available." };
}
