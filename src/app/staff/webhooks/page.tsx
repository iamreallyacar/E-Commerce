import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listWebhookEvents } from "@/orders";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../staff-nav";
import { retryWebhookEventAction } from "./actions";

export default function StaffWebhooksPage() {
  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffWebhooksContent />
      </Suspense>
    </main>
  );
}

async function StaffWebhooksContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const events = await listWebhookEvents();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Stripe webhook events</h1>
        <StaffNav />
      </div>

      {events.length === 0 ? (
        <p className="text-stone-600">No verified Stripe webhook events have been received yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-300">
                <th className="py-2 pr-4">Received</th>
                <th className="py-2 pr-4">Event</th>
                <th className="py-2 pr-4">Order</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Summary &amp; error</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-b border-stone-200 align-top">
                  <td className="py-2 pr-4 whitespace-nowrap text-stone-600">
                    {event.receivedAt.toISOString().replace("T", " ").slice(0, 19)}
                  </td>
                  <td className="py-2 pr-4">
                    <div className="font-medium">{event.eventType}</div>
                    <div className="font-mono text-xs text-stone-500">{event.stripeEventId}</div>
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {event.orderNumber !== null ? (
                      <Link href={`/staff/orders/${event.orderNumber}`} className="underline">
                        {event.orderNumber}
                      </Link>
                    ) : (
                      <span className="text-stone-500">—</span>
                    )}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap capitalize">{event.status}</td>
                  <td className="py-2 pr-4">
                    <div>{event.summary}</div>
                    {event.error !== null && (
                      <div className="mt-1 text-xs text-red-700">{event.error}</div>
                    )}
                  </td>
                  <td className="py-2 whitespace-nowrap">
                    {event.status === "failed" ? (
                      <form action={retryWebhookEventAction}>
                        <input type="hidden" name="eventId" value={event.id} />
                        <button
                          type="submit"
                          className="rounded border border-stone-800 px-3 py-1 text-xs font-medium hover:bg-stone-100"
                        >
                          Retry
                        </button>
                      </form>
                    ) : (
                      <span className="text-stone-400">—</span>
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
