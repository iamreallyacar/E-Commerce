import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { settings } from "./settings";

/** The database client or an open transaction, for code that works in either. */
export type DatabaseClient = Prisma.TransactionClient;

// Kept on globalThis because next dev re-runs this module at each reload, which would otherwise
// open a new connection pool every time; elsewhere it is simply one client per copy of the store.
const storeGlobals = globalThis as typeof globalThis & { storeDatabase?: PrismaClient };

/** The one database client, created on first use, which also checks every setting. */
export function database(): PrismaClient {
  storeGlobals.storeDatabase ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: settings().databaseUrl }),
  });
  return storeGlobals.storeDatabase;
}

/** Closes the client, so a command such as setup can end. */
export async function disconnectDatabase(): Promise<void> {
  const client = storeGlobals.storeDatabase;
  storeGlobals.storeDatabase = undefined;
  await client?.$disconnect();
}

/**
 * Runs work in one transaction, committing when it resolves and rolling back when it throws. The
 * caller sets the time limit, since only it knows what runs inside (Design rules in ARCHITECTURE.md).
 */
export function inTransaction<T>(
  work: (transaction: DatabaseClient) => Promise<T>,
  options: { timeLimitMs: number },
): Promise<T> {
  return database().$transaction(work, { timeout: options.timeLimitMs, maxWait: options.timeLimitMs });
}
