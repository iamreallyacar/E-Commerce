import { replaceWithStartingAccounts } from "@/accounts";
import { replaceWithStartingCarts } from "@/cart";
import { replaceWithStartingCatalogue } from "@/catalogue";
import { inTransaction, settings } from "@/environment";
import { replaceWithStartingOrders } from "@/orders";
import { replaceWithStartingStock } from "@/stock";
import { startingData } from "./starting-data";

const RESET_TIME_LIMIT_MS = 30_000;
// Any fixed number works, as long as no other advisory lock in the store uses it.
const RESET_LOCK_KEY = 46_039n;

/** Puts the starting data back in one transaction, which only one reset at a time can hold. */
export async function resetToStartingData(): Promise<void> {
  const data = startingData(settings().publicAddress);
  await inTransaction(
    async (transaction) => {
      // pg_advisory_xact_lock returns void, which $queryRaw can't read.
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(${RESET_LOCK_KEY})`;
      // In the order of the reset walkthrough in ARCHITECTURE.md: orders, carts, stock, the catalogue,
      // then accounts.
      await replaceWithStartingOrders(transaction, data.orders);
      await replaceWithStartingCarts(transaction, data.carts);
      await replaceWithStartingStock(transaction, data.stock);
      await replaceWithStartingCatalogue(transaction, data.categories, data.products);
      await replaceWithStartingAccounts(transaction, data.accounts);
    },
    { timeLimitMs: RESET_TIME_LIMIT_MS },
  );
}
