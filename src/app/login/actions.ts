"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logIn } from "@/accounts";
import { settings } from "@/environment";
import { LOGIN_COOKIE_NAME, loginCookieOptions } from "@/pages-support/login-cookie";
import { safeReturnPath } from "@/pages-support/return-to";

export interface LoginFormState {
  email: string;
  message: string | null;
}

// SYS-2's one message, which doesn't say which part was wrong.
const REFUSED_MESSAGE = "The email or password is wrong.";

export async function logInFromForm(_previous: LoginFormState, form: FormData): Promise<LoginFormState> {
  const email = textFrom(form, "email");
  const outcome = await logIn(email, textFrom(form, "password"));
  if (!outcome.ok) {
    // The password is never sent back to the browser (SYS-6).
    return { email, message: REFUSED_MESSAGE };
  }
  (await cookies()).set(LOGIN_COOKIE_NAME, outcome.token, loginCookieOptions(settings().publicAddress, outcome.endsAt));
  redirect(safeReturnPath(textFrom(form, "next")));
}

// A request made outside the form can send a file or nothing, which counts as empty.
function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}
