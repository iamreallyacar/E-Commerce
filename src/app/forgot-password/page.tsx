import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto w-full max-w-md p-4 sm:p-8">
      <h1 className="mb-2 text-2xl font-semibold">Forgot password</h1>
      <p className="mb-6 text-sm text-stone-600">
        Enter your customer account email address and we will send a single-use password reset link valid for 30 minutes.
      </p>
      <ForgotPasswordForm />
    </main>
  );
}
