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

const REFUSED_MESSAGE = "The email or password is wrong.";

export async function logInFromForm(_previous: LoginFormState, form: FormData): Promise<LoginFormState> {
  const email = textFrom(form, "email");
  const outcome = await logIn(email, textFrom(form, "password"));
  if (!outcome.ok) {
    return { email, message: REFUSED_MESSAGE };
  }
  (await cookies()).set(LOGIN_COOKIE_NAME, outcome.token, loginCookieOptions(settings().publicAddress, outcome.endsAt));
  redirect(safeReturnPath(textFrom(form, "next")));
}

function textFrom(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}
