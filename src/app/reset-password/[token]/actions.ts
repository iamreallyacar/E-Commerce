"use server";

import { completePasswordReset } from "@/accounts";

export interface ResetPasswordFormState {
  succeeded: boolean;
  error: string | null;
}

export async function resetPasswordFromForm(
  _previous: ResetPasswordFormState,
  formData: FormData,
): Promise<ResetPasswordFormState> {
  const rawToken = formData.get("token");
  const rawPassword = formData.get("password");
  const token = typeof rawToken === "string" ? rawToken : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";
  const outcome = await completePasswordReset(token, password);
  if (!outcome.ok) {
    if (outcome.refusal === "password-too-short") {
      return { succeeded: false, error: "Use a password of at least 8 characters." };
    }
    return {
      succeeded: false,
      error: "This password reset link is invalid or has expired. Please request a new one.",
    };
  }
  return { succeeded: true, error: null };
}
