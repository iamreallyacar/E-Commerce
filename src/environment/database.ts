import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { settings } from "./settings";

export type DatabaseClient = Prisma.TransactionClient;

const storeGlobals = globalThis as typeof globalThis & { storeDatabase?: PrismaClient };

export function database(): PrismaClient {
  storeGlobals.storeDatabase ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: settings().databaseUrl,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
      statement_timeout: 30_000,
    }),
  });
  return storeGlobals.storeDatabase;
}

export async function disconnectDatabase(): Promise<void> {
  const client = storeGlobals.storeDatabase;
  storeGlobals.storeDatabase = undefined;
  await client?.$disconnect();
}

export function inTransaction<T>(
  work: (transaction: DatabaseClient) => Promise<T>,
  options: { timeLimitMs: number },
): Promise<T> {
  return database().$transaction(work, { timeout: options.timeLimitMs, maxWait: options.timeLimitMs });
}
