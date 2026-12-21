import { randomUUID } from "node:crypto";
import { database, now } from "@/environment";
import { Prisma } from "@/generated/prisma/client";
import type { EmailTransport, OutboxEmailPayload } from "./types";

export const demoInboxTransport: EmailTransport = {
  async send(email: OutboxEmailPayload): Promise<void> {
    try {
      await database().demoInboxMessage.create({
        data: {
          id: `inbox-${randomUUID()}`,
          outboxEmailId: email.id,
          recipientEmail: email.recipientEmail,
          subject: email.subject,
          bodyText: email.bodyText,
          linksJson: JSON.stringify(email.links),
          deliveredAt: now(),
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return;
      }
      throw error;
    }
  },
};
