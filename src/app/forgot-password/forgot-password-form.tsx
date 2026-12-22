"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetFromForm, type ForgotPasswordFormState } from "./actions";

const EMPTY_FORM: ForgotPasswordFormState = { email: "", submitted: false };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetFromForm, EMPTY_FORM);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {!pending && state.submitted && (
        <div role="status" className="brand-alert-info text-sm">
          <p>
            If an eligible customer account exists for that email address, we have sent a password reset link.
          </p>
          <p className="mt-2">
            In this demo store, you can open it in the{" "}
            <Link href="/demo/inbox" className="brand-link font-medium">
              Demo Inbox
            </Link>
            .
          </p>
        </div>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          className="brand-input"
        />
      </label>
      <button type="submit" disabled={pending} className="brand-btn-primary mt-1 w-full py-2.5">
        Send reset link
      </button>
      <p className="border-t border-border-subtle pt-4 text-sm text-ink-muted">
        <Link href="/login" className="brand-link">
          Back to log in
        </Link>
      </p>
    </form>
  );
}
