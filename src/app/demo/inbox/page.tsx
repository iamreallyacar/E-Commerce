import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { drainOutbox, listDemoInboxMessages } from "@/email";

interface DemoInboxPageProps {
  searchParams: Promise<{ recipient?: string }>;
}

export default function DemoInboxPage({ searchParams }: DemoInboxPageProps) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="mb-2 text-2xl font-semibold sm:text-3xl">Demo Inbox</h1>
      <p className="mb-6 text-sm text-ink-muted">
        Emails sent by the demo store appear here instead of being delivered to external mail servers.
      </p>
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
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
    <div className="space-y-6">
      <form
        method="get"
        action="/demo/inbox"
        className="brand-card flex flex-wrap items-end gap-3 p-4"
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Filter by recipient email
          <input
            name="recipient"
            type="email"
            defaultValue={recipient}
            placeholder="customer@example.com"
            className="brand-input font-normal normal-case"
          />
        </label>
        <button type="submit" className="brand-btn-primary">
          Filter
        </button>
        {recipient.length > 0 && (
          <Link href="/demo/inbox" className="brand-link px-2 py-2 text-sm font-medium">
            Clear
          </Link>
        )}
      </form>

      {messages.length === 0 ? (
        <div className="brand-card p-8 text-center text-sm text-ink-muted">
          {recipient.length > 0
            ? `No delivered emails found for ${recipient}.`
            : "No delivered emails yet."}
        </div>
      ) : (
        <ul className="space-y-4">
          {messages.map((message) => (
            <li key={message.id} className="brand-card flex flex-col gap-3 p-5 break-words">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">{message.subject}</h2>
                  <p className="text-sm text-ink-muted">To: {message.recipientEmail}</p>
                </div>
                <time
                  dateTime={message.deliveredAt.toISOString()}
                  className="font-mono text-xs text-ink-subtle"
                >
                  {message.deliveredAt.toISOString()}
                </time>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {message.bodyText}
              </p>
              {message.links.length > 0 && (
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {message.links.map((link) => (
                    <Link
                      key={`${message.id}-${link.href}`}
                      href={link.href}
                      className="brand-btn-primary text-sm"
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
