import { Suspense } from "react";
import { ResetPasswordForm } from "./reset-password-form";

interface ResetPasswordPageProps {
  params: Promise<{ token: string }>;
}

export default function ResetPasswordPage({ params }: ResetPasswordPageProps) {
  return (
    <main className="mx-auto w-full max-w-md p-4 sm:p-8">
      <h1 className="mb-2 text-2xl font-semibold">Reset password</h1>
      <p className="mb-6 text-sm text-stone-600">
        Choose a new password for your customer account.
      </p>
      <Suspense fallback={<p>Loading…</p>}>
        <ResetPasswordContent params={params} />
      </Suspense>
    </main>
  );
}

async function ResetPasswordContent({ params }: ResetPasswordPageProps) {
  const { token } = await params;
  return <ResetPasswordForm token={token} />;
}
