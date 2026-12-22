import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listWebhookEvents } from "@/orders";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../staff-nav";
import { retryWebhookEventAction } from "./actions";

export default function StaffWebhooksPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <StaffWebhooksContent />
      </Suspense>
    </main>
  );
}

async function StaffWebhooksContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const events = await listWebhookEvents();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Stripe webhook events</h1>
        <StaffNav />
      </div>

      {events.length === 0 ? (
        <div className="brand-card p-8 text-center text-sm text-ink-muted">
          No verified Stripe webhook events have been received yet.
        </div>
      ) : (
        <div className="brand-table-wrap">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle/70 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Summary &amp; error</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {events.map((event) => (
                <tr key={event.id} className="align-top">
                  <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-ink-muted">
                    {event.receivedAt.toISOString().replace("T", " ").slice(0, 19)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">{event.eventType}</div>
                    <div className="font-mono text-xs text-ink-subtle">{event.stripeEventId}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                    {event.orderNumber !== null ? (
                      <Link href={`/staff/orders/${event.orderNumber}`} className="brand-link">
                        {event.orderNumber}
                      </Link>
                    ) : (
                      <span className="text-ink-subtle">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`brand-badge capitalize ${
                        event.status === "failed"
                          ? "brand-badge-danger"
                          : event.status === "processed"
                            ? "brand-badge-forest"
                            : "brand-badge-neutral"
                      }`}
                    >
                      {event.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-foreground">{event.summary}</div>
                    {event.error !== null && (
                      <div className="mt-1 text-xs font-medium text-danger">{event.error}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {event.status === "failed" ? (
                      <form action={retryWebhookEventAction}>
                        <input type="hidden" name="eventId" value={event.id} />
                        <button type="submit" className="brand-btn-secondary py-1 text-xs">
                          Retry
                        </button>
                      </form>
                    ) : (
                      <span className="text-ink-subtle">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
