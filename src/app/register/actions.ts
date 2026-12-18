"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { registerCustomer, type RegisterOutcome } from "@/accounts";
import { mergeVisitorCart } from "@/cart";
import { settings } from "@/environment";
import { LOGIN_COOKIE_NAME, loginCookieOptions } from "@/pages-support/login-cookie";
import { safeReturnPath } from "@/pages-support/return-to";
import { parseVisitorCartCookie, VISITOR_CART_COOKIE_NAME } from "@/pages-support/visitor-cart-cookie";

export interface RegisterFormState {
  name: string;
  email: string;
  message: string | null;
}

type RegisterRefusal = Extract<RegisterOutcome, { ok: false }>["refusal"];

const REFUSAL_MESSAGES: Record<RegisterRefusal, string> = {
  "name-missing": "Enter your name.",
  "email-invalid": "Enter a valid email address.",
  "password-too-short": "Password needs at least 8 characters.",
  "email-in-use": "This email is already in use.",
};

export async function registerFromForm(_previous: RegisterFormState, form: FormData): Promise<RegisterFormState> {
  const name = textFrom(form, "name");
  const email = textFrom(form, "email");
  const password = textFrom(form, "password");
  const outcome = await registerCustomer(name, email, password);
  if (!outcome.ok) {
    return { name, email, message: REFUSAL_MESSAGES[outcome.refusal] };
  }
  const cookieStore = await cookies();
  cookieStore.set(LOGIN_COOKIE_NAME, outcome.token, loginCookieOptions(settings().publicAddress, outcome.endsAt));
  const visitorLines = parseVisitorCartCookie(cookieStore.get(VISITOR_CART_COOKIE_NAME)?.value);
  if (visitorLines.length > 0) {
    await mergeVisitorCart(outcome.account.id, visitorLines);
  }
  cookieStore.delete(VISITOR_CART_COOKIE_NAME);
  redirect(safeReturnPath(textFrom(form, "next")));
}

function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}
