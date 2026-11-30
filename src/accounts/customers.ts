import type { DatabaseClient } from "@/environment";

export type CustomerContactOutcome =
  | { ok: true; name: string; email: string }
  | { ok: false; refusal: "account-not-found" };

/** Returns a customer's name and email for Orders, or "account-not-found" (CON-13). */
export async function customerContact(db: DatabaseClient, accountId: string): Promise<CustomerContactOutcome> {
  const account = await db.account.findUnique({
    where: { id: accountId },
    select: { name: true, email: true },
  });
  if (account === null) {
    return { ok: false, refusal: "account-not-found" };
  }
  return { ok: true, name: account.name, email: account.email };
}
