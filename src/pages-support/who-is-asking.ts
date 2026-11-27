import { cookies } from "next/headers";
import { cache } from "react";
import { accountForToken, type AccountView } from "@/accounts";
import { LOGIN_COOKIE_NAME } from "./login-cookie";

/**
 * The account behind the request's login cookie, or null for a visitor. It reads the request, so
 * callers sit inside a Suspense boundary; cache() makes one request ask Accounts once.
 */
export const whoIsAsking = cache(async (): Promise<AccountView | null> => {
  const token = (await cookies()).get(LOGIN_COOKIE_NAME)?.value;
  return token === undefined ? null : accountForToken(token);
});

/** The id Catalogue counts held units for: a customer's own, and nobody's for a visitor or staff. */
export function viewerCustomerId(viewer: AccountView | null): string | null {
  return viewer?.role === "customer" ? viewer.id : null;
}
