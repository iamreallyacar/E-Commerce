import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { AccountView } from "@/accounts";
import { customerCart, type CheckedCart } from "@/cart";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export type CheckoutGuardResult =
  | { ok: true; viewer: AccountView; cart: CheckedCart }
  | { ok: false; reason: "not-customer" };

export async function requireCheckoutCustomer(): Promise<CheckoutGuardResult> {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Fcheckout");
  }
  if (viewer.role !== "customer") {
    return { ok: false, reason: "not-customer" };
  }
  const cart = await customerCart(viewer.id);
  if (!cart.canCheckOut) {
    redirect("/cart");
  }
  return { ok: true, viewer, cart };
}
