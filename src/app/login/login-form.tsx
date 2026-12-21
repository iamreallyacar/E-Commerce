"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logInFromForm, type LoginFormState } from "./actions";

const EMPTY_FORM: LoginFormState = { email: "", message: null };

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(logInFromForm, EMPTY_FORM);
  return (
    <form action={formAction} noValidate className="flex max-w-sm flex-col gap-4">
      <input type="hidden" name="next" value={nextPath} />
      {!pending && state.message !== null && (
        <p role="alert" className="text-red-700">
          {state.message}
        </p>
      )}
      <label className="flex flex-col gap-1">
        Email
        <input name="email" type="email" autoComplete="email" defaultValue={state.email} className="rounded border border-stone-400 p-2" />
      </label>
      <label className="flex flex-col gap-1">
        Password
        <input name="password" type="password" autoComplete="current-password" className="rounded border border-stone-400 p-2" />
      </label>
      <button type="submit" disabled={pending} className="rounded bg-stone-800 p-2 text-white disabled:opacity-60">
        Log in
      </button>
      <p className="text-sm text-stone-600">
        <Link href="/forgot-password" className="underline">
          Forgot password?
        </Link>
      </p>
      <p className="text-sm text-stone-600">
        New customer?{" "}
        <Link
          href={nextPath !== "/" ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
          className="underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
