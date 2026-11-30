"use client";

import { useActionState } from "react";
import { logInFromForm, type LoginFormState } from "./actions";

const EMPTY_FORM: LoginFormState = { email: "", message: null };

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(logInFromForm, EMPTY_FORM);
  return (
    // noValidate, so a badly formed email reaches the store's own check and its message (SYS-2).
    <form action={formAction} noValidate className="flex max-w-sm flex-col gap-4">
      <input type="hidden" name="next" value={nextPath} />
      {state.message !== null && (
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
    </form>
  );
}
