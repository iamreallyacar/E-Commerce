import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { drainOutbox, listDemoInboxMessages } from "@/email";
import { whoIsAsking } from "@/pages-support/who-is-asking";

interface DemoInboxPageProps {
  searchParams: Promise<{ recipient?: string | string[] }>;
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
  const viewer = await whoIsAsking();

  if (viewer === null) {
    return (
      <div className="brand-card space-y-3 p-6 text-sm text-ink-muted">
        <p>Log in to your customer account to view emails delivered to your address.</p>
        <p>
          <Link href="/login?next=/demo/inbox" className="brand-link font-medium">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  if (viewer.role === "staff") {
    return (
      <div className="brand-card space-y-3 p-6 text-sm text-ink-muted">
        <p>Staff accounts inspect email delivery status in the staff outbox.</p>
        <p>
          <Link href="/staff/emails" className="brand-link font-medium">
            Open Staff Email Outbox
          </Link>
        </p>
      </div>
    );
  }

  await drainOutbox().catch((error: unknown) => {
    console.warn("Outbox drain failed on Demo Inbox:", error instanceof Error ? error.message : String(error));
  });
  const params = await searchParams;
  const rawRecipient = typeof params.recipient === "string" ? params.recipient : "";
  const recipientFilter = rawRecipient.trim();
  const normalizedFilter = recipientFilter.toLowerCase();
  const matchesOwner = normalizedFilter === "" || normalizedFilter === viewer.email.toLowerCase();
  const messages = matchesOwner
    ? await listDemoInboxMessages({ recipientEmail: viewer.email })
    : [];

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
            defaultValue={recipientFilter}
            placeholder={viewer.email}
            className="brand-input font-normal normal-case"
          />
        </label>
        <button type="submit" className="brand-btn-primary text-sm">
          Filter
        </button>
        {recipientFilter !== "" && (
          <Link href="/demo/inbox" className="brand-btn-secondary text-sm">
            Clear
          </Link>
        )}
      </form>

      {messages.length === 0 ? (
        <div className="brand-card p-8 text-center text-sm text-ink-muted">
          {recipientFilter !== ""
            ? `No messages found for ${recipientFilter}.`
            : "No demo emails have been sent to your account yet."}
        </div>
      ) : (
        <ul className="space-y-4">
          {messages.map((message) => (
            <li key={message.id} className="brand-card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">{message.subject}</h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    To: <span className="font-mono text-foreground">{message.recipientEmail}</span>
                  </p>
                </div>
                <time className="text-xs text-ink-subtle tabular-nums">
                  {message.deliveredAt.toISOString().replace("T", " ").slice(0, 19)} UTC
                </time>
              </div>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground">
                {message.bodyText}
              </pre>
              {message.links.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {message.links.map((link) => (
                    <Link
                      key={`${message.id}-${link.href}`}
                      href={link.href}
                      className="brand-btn-primary text-xs"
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
