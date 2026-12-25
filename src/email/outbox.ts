import { randomUUID } from "node:crypto";
import { database, inTransaction, now, type DatabaseClient } from "@/environment";
import { demoInboxTransport } from "./transport";
import {
  parseLinksJson,
  type DrainOutboxResult,
  type EmailTransport,
  type EnqueueEmailInput,
  type OutboxEmailKind,
  type OutboxEmailPayload,
  type OutboxEmailStatus,
  type OutboxEmailView,
  type RetryOutboxEmailOutcome,
} from "./types";

const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_DRAIN_LIMIT = 20;
const CLAIM_LEASE_MS = 30_000;
const BASE_RETRY_BACKOFF_MS = 15_000;
const DRAIN_TIME_LIMIT_MS = 5_000;

interface ClaimedRow {
  id: string;
  kind: string;
  recipient_email: string;
  subject: string;
  body_text: string;
  links_json: string;
  order_number: string | null;
  attempts: number;
  max_attempts: number;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function retryBackoffMs(attempts: number): number {
  return BASE_RETRY_BACKOFF_MS * Math.pow(2, Math.max(0, attempts - 1));
}

export async function enqueueEmailInTransaction(
  transaction: DatabaseClient,
  input: EnqueueEmailInput,
): Promise<string> {
  const id = `email-${randomUUID()}`;
  const currentTime = now();
  await transaction.outboxEmail.create({
    data: {
      id,
      kind: input.kind,
      recipientEmail: normalizeEmail(input.recipientEmail),
      subject: input.subject,
      bodyText: input.bodyText,
      linksJson: JSON.stringify(input.links ?? []),
      orderNumber: input.orderNumber ?? null,
      status: "pending",
      attempts: 0,
      maxAttempts: input.maxAttempts ?? DEFAULT_MAX_ATTEMPTS,
      lastError: null,
      createdAt: currentTime,
      nextAttemptAt: currentTime,
      sentAt: null,
    },
  });
  return id;
}

const SEND_TIMEOUT_MS = 20_000;

async function sendWithTimeout(transport: EmailTransport, payload: OutboxEmailPayload): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      transport.send(payload),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Email transport timed out after ${String(SEND_TIMEOUT_MS)}ms`));
        }, SEND_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function drainOutbox(options?: {
  transport?: EmailTransport;
  limit?: number;
}): Promise<DrainOutboxResult> {
  const transport = options?.transport ?? demoInboxTransport;
  const limit = options?.limit ?? DEFAULT_DRAIN_LIMIT;
  const claimTime = now();
  const leaseUntil = new Date(claimTime.getTime() + CLAIM_LEASE_MS);

  const claimed = await inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`
        UPDATE outbox_email
        SET status = 'failed',
            last_error = COALESCE(last_error, 'Delivery timed out after maximum attempts')
        WHERE status = 'pending'
          AND attempts >= max_attempts
          AND next_attempt_at <= ${claimTime}
      `;
      const rows = await transaction.$queryRaw<ClaimedRow[]>`
        SELECT id, kind, recipient_email, subject, body_text, links_json, order_number, attempts, max_attempts
        FROM outbox_email
        WHERE status = 'pending' AND attempts < max_attempts AND next_attempt_at <= ${claimTime}
        ORDER BY next_attempt_at ASC, created_at ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      `;
      if (rows.length === 0) {
        return [];
      }
      const updated: ClaimedRow[] = [];
      for (const row of rows) {
        const nextAttempts = row.attempts + 1;
        await transaction.outboxEmail.update({
          where: { id: row.id },
          data: {
            attempts: nextAttempts,
            nextAttemptAt: leaseUntil,
          },
        });
        updated.push({ ...row, attempts: nextAttempts });
      }
      return updated;
    },
    { timeLimitMs: DRAIN_TIME_LIMIT_MS },
  );

  let sent = 0;
  let retried = 0;
  let failed = 0;

  for (const row of claimed) {
    const payload: OutboxEmailPayload = {
      id: row.id,
      kind: row.kind as OutboxEmailKind,
      recipientEmail: row.recipient_email,
      subject: row.subject,
      bodyText: row.body_text,
      links: parseLinksJson(row.links_json),
      orderNumber: row.order_number,
    };

    try {
      await sendWithTimeout(transport, payload);
      const completed = await database().outboxEmail.updateMany({
        where: { id: row.id, status: "pending", attempts: row.attempts },
        data: {
          status: "sent",
          lastError: null,
          sentAt: now(),
        },
      });
      if (completed.count > 0) {
        sent += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const exhausted = row.attempts >= row.max_attempts;
      const updated = await database().outboxEmail.updateMany({
        where: { id: row.id, status: "pending", attempts: row.attempts },
        data: {
          status: exhausted ? "failed" : "pending",
          lastError: message,
          nextAttemptAt: exhausted
            ? now()
            : new Date(now().getTime() + retryBackoffMs(row.attempts)),
        },
      });
      if (updated.count > 0) {
        if (exhausted) {
          failed += 1;
        } else {
          retried += 1;
        }
      }
    }
  }

  return { claimed: claimed.length, sent, retried, failed };
}

export async function listOutboxEmailsForOrder(orderNumber: string): Promise<OutboxEmailView[]> {
  const rows = await database().outboxEmail.findMany({
    where: { orderNumber },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return rows.map(toOutboxEmailView);
}

export async function listOutboxEmails(options?: { limit?: number }): Promise<OutboxEmailView[]> {
  const rows = await database().outboxEmail.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: options?.limit ?? 100,
  });
  return rows.map(toOutboxEmailView);
}

export async function retryOutboxEmail(
  emailId: string,
  options?: { transport?: EmailTransport },
): Promise<RetryOutboxEmailOutcome> {
  const existing = await database().outboxEmail.findUnique({ where: { id: emailId } });
  if (existing === null) {
    return { ok: false, refusal: "email-not-found" };
  }
  if (existing.status !== "failed") {
    return { ok: false, refusal: "not-failed" };
  }

  const resetResult = await database().outboxEmail.updateMany({
    where: { id: existing.id, status: "failed" },
    data: {
      status: "pending",
      attempts: 0,
      lastError: null,
      nextAttemptAt: now(),
    },
  });
  if (resetResult.count === 0) {
    return { ok: false, refusal: "not-failed" };
  }

  await drainOutbox({ transport: options?.transport });

  const updated = await database().outboxEmail.findUnique({ where: { id: existing.id } });
  if (updated === null) {
    return { ok: false, refusal: "email-not-found" };
  }
  return { ok: true, status: updated.status as OutboxEmailStatus };
}

export async function clearEmailsAndInbox(transaction: DatabaseClient): Promise<void> {
  await transaction.demoInboxMessage.deleteMany();
  await transaction.outboxEmail.deleteMany();
}

function toOutboxEmailView(row: {
  id: string;
  kind: string;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  linksJson: string;
  orderNumber: string | null;
  status: string;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  createdAt: Date;
  nextAttemptAt: Date;
  sentAt: Date | null;
}): OutboxEmailView {
  return {
    id: row.id,
    kind: row.kind as OutboxEmailKind,
    recipientEmail: row.recipientEmail,
    subject: row.subject,
    bodyText: row.bodyText,
    links: parseLinksJson(row.linksJson),
    orderNumber: row.orderNumber,
    status: row.status as OutboxEmailStatus,
    attempts: row.attempts,
    maxAttempts: row.maxAttempts,
    lastError: row.lastError,
    createdAt: row.createdAt,
    nextAttemptAt: row.nextAttemptAt,
    sentAt: row.sentAt,
  };
}
