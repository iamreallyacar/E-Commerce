export type OutboxEmailKind = "order_confirmation" | "order_refund" | "password_reset";

export type OutboxEmailStatus = "pending" | "sent" | "failed";

export interface OutboxEmailLink {
  label: string;
  href: string;
}

export interface OutboxEmailPayload {
  id: string;
  kind: OutboxEmailKind;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  links: OutboxEmailLink[];
  orderNumber: string | null;
}

export interface OutboxEmailView {
  id: string;
  kind: OutboxEmailKind;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  links: OutboxEmailLink[];
  orderNumber: string | null;
  status: OutboxEmailStatus;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  createdAt: Date;
  nextAttemptAt: Date;
  sentAt: Date | null;
}

export interface DemoInboxMessageView {
  id: string;
  outboxEmailId: string;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  links: OutboxEmailLink[];
  deliveredAt: Date;
}

export interface EmailTransport {
  send(email: OutboxEmailPayload): Promise<void>;
}

export interface EnqueueEmailInput {
  kind: OutboxEmailKind;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  links?: OutboxEmailLink[];
  orderNumber?: string | null;
  maxAttempts?: number;
}

export interface DrainOutboxResult {
  claimed: number;
  sent: number;
  retried: number;
  failed: number;
}

export type RetryOutboxEmailOutcome =
  | { ok: true; status: OutboxEmailStatus }
  | { ok: false; refusal: "email-not-found" | "not-failed" };

export function parseLinksJson(raw: string): OutboxEmailLink[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const links: OutboxEmailLink[] = [];
    for (const item of parsed) {
      if (
        typeof item === "object" &&
        item !== null &&
        "label" in item &&
        "href" in item &&
        typeof (item as { label: unknown }).label === "string" &&
        typeof (item as { href: unknown }).href === "string"
      ) {
        links.push({
          label: (item as { label: string }).label,
          href: (item as { href: string }).href,
        });
      }
    }
    return links;
  } catch {
    return [];
  }
}
