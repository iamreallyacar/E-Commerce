"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { logIn, logOut } from "@/accounts";
import { mergeVisitorCart } from "@/cart";
import { settings } from "@/environment";
import { LOGIN_COOKIE_NAME, loginCookieOptions } from "@/pages-support/login-cookie";
import { safeReturnPath } from "@/pages-support/return-to";
import { parseVisitorCartCookie, VISITOR_CART_COOKIE_NAME } from "@/pages-support/visitor-cart-cookie";

export interface LoginFormState {
  email: string;
  message: string | null;
}

const REFUSED_MESSAGE = "The email or password is wrong.";

export async function logInFromForm(_previous: LoginFormState, form: FormData): Promise<LoginFormState> {
  const email = textFrom(form, "email");
  const connection = await requestConnection();
  const outcome = await logIn(email, textFrom(form, "password"), connection);
  if (!outcome.ok) {
    if (outcome.refusal === "too-many-attempts") {
      const unit = outcome.retryAfterMinutes === 1 ? "minute" : "minutes";
      return { email, message: `Too many attempts. Try again in ${String(outcome.retryAfterMinutes)} ${unit}.` };
    }
    return { email, message: REFUSED_MESSAGE };
  }
  const cookieStore = await cookies();
  cookieStore.set(LOGIN_COOKIE_NAME, outcome.token, loginCookieOptions(settings().publicAddress, outcome.endsAt));
  const visitorLines = parseVisitorCartCookie(cookieStore.get(VISITOR_CART_COOKIE_NAME)?.value);
  if (outcome.account.role === "customer" && visitorLines.length > 0) {
    await mergeVisitorCart(outcome.account.id, visitorLines);
  }
  cookieStore.delete(VISITOR_CART_COOKIE_NAME);
  if (outcome.account.role === "staff") {
    redirect("/staff");
  }
  redirect(safeReturnPath(textFrom(form, "next")));
}

export async function logOutFromHeader(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(LOGIN_COOKIE_NAME)?.value;
  if (token !== undefined) {
    await logOut(token);
  }
  cookieStore.delete(LOGIN_COOKIE_NAME);
  cookieStore.delete(VISITOR_CART_COOKIE_NAME);
  redirect("/");
}

function isLoopbackIp(ip: string): boolean {
  return ip === "::1" || ip === "127.0.0.1" || ip === "::ffff:127.0.0.1";
}

async function requestConnection(): Promise<string> {
  const requestHeaders = await headers();
  const forwardedParts = requestHeaders
    .get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "");
  const forwarded = forwardedParts?.[forwardedParts.length - 1];
  if (forwarded !== undefined && forwarded !== "" && !isLoopbackIp(forwarded)) {
    return forwarded;
  }
  const realIp = requestHeaders.get("x-real-ip")?.trim();
  if (realIp !== undefined && realIp !== "") {
    return realIp;
  }
  if (forwarded !== undefined && forwarded !== "") {
    return forwarded;
  }
  return "unknown";
}

function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}
