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

const STATUS_BADGE: Record<OutboxEmailStatus, string> = {
  pending: "brand-badge brand-badge-amber",
  sent: "brand-badge brand-badge-forest",
  failed: "brand-badge brand-badge-danger",
};

export default function StaffEmailsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <StaffEmailsContent />
      </Suspense>
    </main>
  );
}

async function StaffEmailsContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const emails = await listOutboxEmails();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Email Outbox</h1>
        <StaffNav />
      </div>

      {emails.length === 0 ? (
        <div className="brand-card p-8 text-center text-sm text-ink-muted">
          No outbox emails recorded yet.
        </div>
      ) : (
        <ul className="space-y-3">
          {emails.map((email) => (
            <li key={email.id} className="brand-card flex flex-col gap-2 p-5 text-sm break-words">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={STATUS_BADGE[email.status]}>{STATUS_LABELS[email.status]}</span>
                  <span className="font-semibold text-foreground">{KIND_LABELS[email.kind]}</span>
                  {email.orderNumber !== null && (
                    <Link href={`/staff/orders/${email.orderNumber}`} className="brand-link font-mono text-xs">
                      Order {email.orderNumber}
                    </Link>
                  )}
                </div>
                <span className="tabular-nums text-xs text-ink-subtle">
                  Attempts: {email.attempts}/{email.maxAttempts}
                </span>
              </div>
              <p className="font-medium text-foreground">{email.subject}</p>
              <p className="text-xs text-ink-muted">
                To: {email.recipientEmail} · Created: {email.createdAt.toISOString()}
                {email.sentAt !== null ? ` · Sent: ${email.sentAt.toISOString()}` : ""}
              </p>
              {email.lastError !== null && (
                <p className="text-xs font-medium text-danger">Last error: {email.lastError}</p>
              )}
              {email.status === "failed" && (
                <form action={retryOutboxEmailAction} className="pt-1">
                  <input type="hidden" name="emailId" value={email.id} />
                  {email.orderNumber !== null && (
                    <input type="hidden" name="orderNumber" value={email.orderNumber} />
                  )}
                  <button type="submit" className="brand-btn-secondary py-1 text-xs">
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
