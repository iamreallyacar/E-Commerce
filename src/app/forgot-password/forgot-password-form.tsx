"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetFromForm, type ForgotPasswordFormState } from "./actions";

const EMPTY_FORM: ForgotPasswordFormState = { email: "", submitted: false };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetFromForm, EMPTY_FORM);

  return (
    <form action={formAction} noValidate className="flex max-w-sm flex-col gap-4">
      {!pending && state.submitted && (
        <div role="status" className="rounded border border-stone-300 bg-stone-50 p-3 text-sm text-stone-800">
          <p>
            If an eligible customer account exists for that email address, we have sent a password reset link.
          </p>
          <p className="mt-2">
            In this demo store, you can open it in the{" "}
            <Link href="/demo/inbox" className="underline">
              Demo Inbox
            </Link>
            .
          </p>
        </div>
      )}
      <label className="flex flex-col gap-1">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          className="rounded border border-stone-400 p-2"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-stone-800 p-2 text-white disabled:opacity-60"
      >
        Send reset link
      </button>
      <p className="text-sm text-stone-600">
        <Link href="/login" className="underline">
          Back to log in
        </Link>
      </p>
    </form>
  );
}
