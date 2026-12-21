"use server";

import { requestPasswordReset } from "@/accounts";

export interface ForgotPasswordFormState {
  email: string;
  submitted: boolean;
}

export async function requestPasswordResetFromForm(
  _previous: ForgotPasswordFormState,
  formData: FormData,
): Promise<ForgotPasswordFormState> {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail.trim() : "";
  await requestPasswordReset(email);
  return { email, submitted: true };
}
