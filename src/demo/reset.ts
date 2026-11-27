import { inTransaction } from "@/environment";

const RESET_TIME_LIMIT_MS = 30_000;
// Any fixed number works, as long as no other advisory lock in the store uses it.
const RESET_LOCK_KEY = 46_039n;

/** Puts the starting data back in one transaction, which only one reset at a time can hold. */
export async function resetToStartingData(): Promise<void> {
  await inTransaction(
    async (transaction) => {
      // pg_advisory_xact_lock returns void, which $queryRaw can't read.
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(${RESET_LOCK_KEY})`;
      // Each later slice adds its component's part here, in the order of the reset walkthrough in
      // ARCHITECTURE.md: orders, carts, stock, the catalogue, then accounts.
    },
    { timeLimitMs: RESET_TIME_LIMIT_MS },
  );
}
