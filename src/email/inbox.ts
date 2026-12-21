import { database } from "@/environment";
import { parseLinksJson, type DemoInboxMessageView } from "./types";

export async function listDemoInboxMessages(options?: {
  recipientEmail?: string;
  limit?: number;
}): Promise<DemoInboxMessageView[]> {
  const normalizedRecipient = options?.recipientEmail?.trim().toLowerCase() ?? "";
  const rows = await database().demoInboxMessage.findMany({
    where: normalizedRecipient.length > 0 ? { recipientEmail: normalizedRecipient } : undefined,
    orderBy: [{ deliveredAt: "desc" }, { id: "desc" }],
    take: options?.limit ?? 100,
  });
  return rows.map((row) => ({
    id: row.id,
    outboxEmailId: row.outboxEmailId,
    recipientEmail: row.recipientEmail,
    subject: row.subject,
    bodyText: row.bodyText,
    links: parseLinksJson(row.linksJson),
    deliveredAt: row.deliveredAt,
  }));
}
