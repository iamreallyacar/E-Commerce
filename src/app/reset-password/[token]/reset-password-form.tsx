"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordFromForm, type ResetPasswordFormState } from "./actions";

const EMPTY_FORM: ResetPasswordFormState = { succeeded: false, error: null };

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordFromForm, EMPTY_FORM);

  if (state.succeeded) {
    return (
      <div role="status" className="brand-alert-success flex flex-col gap-4">
        <p className="text-sm">
          Your password has been updated and all existing sessions have been signed out.
        </p>
        <Link href="/login" className="brand-btn-primary text-center text-sm">
          Log in with new password
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      {!pending && state.error !== null && (
        <p role="alert" className="brand-alert-error text-sm">
          {state.error}
        </p>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          className="brand-input"
        />
        <span className="text-xs font-normal text-ink-muted">At least 8 characters.</span>
      </label>
      <button type="submit" disabled={pending} className="brand-btn-primary mt-1 w-full py-2.5">
        Reset password
      </button>
      <p className="border-t border-border-subtle pt-4 text-sm text-ink-muted">
        <Link href="/forgot-password" className="brand-link">
          Request a new reset link
        </Link>
      </p>
    </form>
  );
}
