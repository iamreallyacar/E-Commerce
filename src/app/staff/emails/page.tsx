import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listOutboxEmails, type OutboxEmailKind, type OutboxEmailStatus } from "@/email";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../staff-nav";
import { retryOutboxEmailAction } from "./actions";

const KIND_LABELS: Record<OutboxEmailKind, string> = {
  order_confirmation: "Order confirmation",
  order_refund: "Order refund",
  password_reset: "Password reset",
};

const STATUS_LABELS: Record<OutboxEmailStatus, string> = {
  pending: "Pending",
  sent: "Sent",
  failed: "Failed",
};

export default function StaffEmailsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffEmailsContent />
      </Suspense>
    </main>
  );
}

async function StaffEmailsContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const emails = await listOutboxEmails();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Email Outbox</h1>
        <StaffNav />
      </div>

      {emails.length === 0 ? (
        <p className="rounded border border-stone-300 p-4 text-sm text-stone-600">
          No outbox emails recorded yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {emails.map((email) => (
            <li
              key={email.id}
              className="flex flex-col gap-2 rounded border border-stone-300 p-4 text-sm break-words"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-stone-200 px-2 py-0.5 text-xs font-semibold">
                    {STATUS_LABELS[email.status]}
                  </span>
                  <span className="font-semibold">{KIND_LABELS[email.kind]}</span>
                  {email.orderNumber !== null && (
                    <Link href={`/staff/orders/${email.orderNumber}`} className="underline">
                      Order {email.orderNumber}
                    </Link>
                  )}
                </div>
                <span className="text-xs text-stone-500">
                  Attempts: {email.attempts}/{email.maxAttempts}
                </span>
              </div>
              <p className="text-stone-800">{email.subject}</p>
              <p className="text-xs text-stone-600">
                To: {email.recipientEmail} · Created: {email.createdAt.toISOString()}
                {email.sentAt !== null ? ` · Sent: ${email.sentAt.toISOString()}` : ""}
              </p>
              {email.lastError !== null && (
                <p className="text-xs text-red-700">Last error: {email.lastError}</p>
              )}
              {email.status === "failed" && (
                <form action={retryOutboxEmailAction} className="pt-1">
                  <input type="hidden" name="emailId" value={email.id} />
                  {email.orderNumber !== null && (
                    <input type="hidden" name="orderNumber" value={email.orderNumber} />
                  )}
                  <button
                    type="submit"
                    className="rounded border border-stone-500 px-3 py-1 text-xs font-medium hover:bg-stone-100"
                  >
                    Retry delivery
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
