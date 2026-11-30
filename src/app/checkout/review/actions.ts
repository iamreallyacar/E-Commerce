"use server";

import { redirect } from "next/navigation";
import { settings } from "@/environment";
import { startPaying } from "@/orders";
import { parseAddress } from "@/pages-support/address-entry";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export interface PayFormState {
  message: string | null;
}

function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}

export async function payFromReview(_previous: PayFormState, form: FormData): Promise<PayFormState> {
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Fcheckout");
  }
  if (viewer.role !== "customer") {
    return { message: "This page is for customer accounts." };
  }

  const parsed = parseAddress({
    postcode: textFrom(form, "postcode"),
    prefecture: textFrom(form, "prefecture"),
    city: textFrom(form, "city"),
    street: textFrom(form, "street"),
    building: textFrom(form, "building"),
  });
  if (!parsed.ok) {
    redirect("/checkout");
  }

  const publicAddress = settings().publicAddress;
  const outcome = await startPaying({
    customerId: viewer.id,
    shippingAddress: parsed.address,
    successAddress: `${publicAddress}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
    leaveAddress: `${publicAddress}/cart`,
  });

  if (outcome.ok) {
    redirect(outcome.paymentPageAddress);
  }
  if (outcome.refusal === "cart-cannot-be-bought") {
    redirect("/cart");
  }
  return { message: "Payment isn't possible right now. Your cart is kept, so please try again later." };
}
