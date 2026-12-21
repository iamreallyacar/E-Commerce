import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { drainOutbox, listDemoInboxMessages } from "@/email";

interface DemoInboxPageProps {
  searchParams: Promise<{ recipient?: string }>;
}

export default function DemoInboxPage({ searchParams }: DemoInboxPageProps) {
  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <h1 className="mb-2 text-2xl font-semibold">Demo Inbox</h1>
      <p className="mb-6 text-sm text-stone-600">
        Emails sent by the demo store appear here instead of being delivered to external mail servers.
      </p>
      <Suspense fallback={<p>Loading…</p>}>
        <DemoInboxContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function DemoInboxContent({ searchParams }: DemoInboxPageProps) {
  await connection();
  await drainOutbox().catch(() => {});
  const params = await searchParams;
  const recipient = (params.recipient ?? "").trim();
  const messages = await listDemoInboxMessages({ recipientEmail: recipient || undefined });

  return (
    <div className="flex flex-col gap-6">
      <form method="get" action="/demo/inbox" className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          Filter by recipient email
          <input
            name="recipient"
            type="email"
            defaultValue={recipient}
            placeholder="customer@example.com"
            className="w-full rounded border border-stone-400 p-2"
          />
        </label>
        <button type="submit" className="rounded bg-stone-800 px-4 py-2 text-sm text-white">
          Filter
        </button>
        {recipient.length > 0 && (
          <Link href="/demo/inbox" className="px-2 py-2 text-sm underline">
            Clear
          </Link>
        )}
      </form>

      {messages.length === 0 ? (
        <p className="rounded border border-stone-300 p-4 text-sm text-stone-600">
          {recipient.length > 0
            ? `No delivered emails found for ${recipient}.`
            : "No delivered emails yet."}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {messages.map((message) => (
            <li
              key={message.id}
              className="flex flex-col gap-3 rounded border border-stone-300 p-4 break-words"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-2">
                <div>
                  <h2 className="text-base font-semibold">{message.subject}</h2>
                  <p className="text-sm text-stone-600">To: {message.recipientEmail}</p>
                </div>
                <time
                  dateTime={message.deliveredAt.toISOString()}
                  className="text-xs text-stone-500"
                >
                  {message.deliveredAt.toISOString()}
                </time>
              </div>
              <p className="whitespace-pre-line text-sm text-stone-800">{message.bodyText}</p>
              {message.links.length > 0 && (
                <div className="flex flex-wrap gap-3 pt-1">
                  {message.links.map((link) => (
                    <Link
                      key={`${message.id}-${link.href}`}
                      href={link.href}
                      className="rounded bg-stone-800 px-3 py-1.5 text-sm text-white"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
