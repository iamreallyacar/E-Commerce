"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordFromForm, type ResetPasswordFormState } from "./actions";

const EMPTY_FORM: ResetPasswordFormState = { succeeded: false, error: null };

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordFromForm, EMPTY_FORM);

  if (state.succeeded) {
    return (
      <div role="status" className="flex max-w-sm flex-col gap-4 rounded border border-stone-300 bg-stone-50 p-4">
        <p className="text-sm text-stone-800">
          Your password has been updated and all existing sessions have been signed out.
        </p>
        <Link href="/login" className="inline-block rounded bg-stone-800 px-4 py-2 text-center text-sm text-white">
          Log in with new password
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex max-w-sm flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      {!pending && state.error !== null && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <label className="flex flex-col gap-1">
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          className="rounded border border-stone-400 p-2"
        />
        <span className="text-xs text-stone-600">At least 8 characters.</span>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-stone-800 p-2 text-white disabled:opacity-60"
      >
        Reset password
      </button>
      <p className="text-sm text-stone-600">
        <Link href="/forgot-password" className="underline">
          Request a new reset link
        </Link>
      </p>
    </form>
  );
}
