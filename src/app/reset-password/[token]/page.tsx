import { Suspense } from "react";
import { ResetPasswordForm } from "./reset-password-form";

interface ResetPasswordPageProps {
  params: Promise<{ token: string }>;
}

export default function ResetPasswordPage({ params }: ResetPasswordPageProps) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8 sm:px-8 sm:py-12">
      <div className="brand-card p-6 sm:p-8">
        <h1 className="mb-2 text-2xl font-semibold">Reset password</h1>
        <p className="mb-6 text-sm text-ink-muted">Choose a new password for your customer account.</p>
        <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
          <ResetPasswordContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function ResetPasswordContent({ params }: ResetPasswordPageProps) {
  const { token } = await params;
  return <ResetPasswordForm token={token} />;
}
