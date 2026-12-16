import { cookies } from "next/headers";
import { cache } from "react";
import { accountForToken, type AccountView } from "@/accounts";
import { LOGIN_COOKIE_NAME } from "./login-cookie";

export const whoIsAsking = cache(async (): Promise<AccountView | null> => {
  const token = (await cookies()).get(LOGIN_COOKIE_NAME)?.value;
  return token === undefined ? null : accountForToken(token);
});

export function viewerCustomerId(viewer: AccountView | null): string | null {
  return viewer?.role === "customer" ? viewer.id : null;
}
