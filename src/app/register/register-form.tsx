"use client";

import { useActionState } from "react";
import { registerFromForm, type RegisterFormState } from "./actions";

const EMPTY_FORM: RegisterFormState = { name: "", email: "", message: null };

export function RegisterForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(registerFromForm, EMPTY_FORM);
  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="next" value={nextPath} />
      {state.message !== null && (
        <p role="alert" className="brand-alert-error text-sm">
          {state.message}
        </p>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Name
        <input
          name="name"
          type="text"
          autoComplete="name"
          defaultValue={state.name}
          className="brand-input"
        />
      </label>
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
          autoComplete="new-password"
          className="brand-input"
        />
      </label>
      <button type="submit" disabled={pending} className="brand-btn-primary mt-1 w-full py-2.5">
        Register
      </button>
    </form>
  );
}
