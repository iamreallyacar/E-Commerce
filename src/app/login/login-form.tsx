"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logInFromForm, type LoginFormState } from "./actions";

const EMPTY_FORM: LoginFormState = { email: "", message: null };

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(logInFromForm, EMPTY_FORM);
  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="next" value={nextPath} />
      {!pending && state.message !== null && (
        <p role="alert" className="brand-alert-error text-sm">
          {state.message}
        </p>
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
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          className="brand-input"
        />
      </label>
      <button type="submit" disabled={pending} className="brand-btn-primary mt-1 w-full py-2.5">
        Log in
      </button>
      <div className="space-y-1.5 border-t border-border-subtle pt-4 text-sm text-ink-muted">
        <p>
          <Link href="/forgot-password" className="brand-link">
            Forgot password?
          </Link>
        </p>
        <p>
          New customer?{" "}
          <Link
            href={nextPath !== "/" ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
            className="brand-link"
          >
            Create an account
          </Link>
        </p>
      </div>
    </form>
  );
}
