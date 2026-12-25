import { replaceWithStartingAccounts } from "@/accounts";
import { replaceWithStartingCarts } from "@/cart";
import { replaceWithStartingCatalogue } from "@/catalogue";
import { clearEmailsAndInbox } from "@/email";
import { inTransaction, settings } from "@/environment";
import { expireStripePaymentPages, replaceWithStartingOrders } from "@/orders";
import { replaceWithStartingStock } from "@/stock";
import { startingData } from "./starting-data";

const RESET_TIME_LIMIT_MS = 30_000;
const RESET_LOCK_KEY = 46_039n;

export async function resetToStartingData(): Promise<void> {
  const data = startingData(settings().publicAddress);
  const pendingReferences = await inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(${RESET_LOCK_KEY})`;
      const refs = await replaceWithStartingOrders(transaction, data.orders);
      await clearEmailsAndInbox(transaction);
      await replaceWithStartingCarts(transaction, data.carts);
      await replaceWithStartingStock(transaction, data.stock);
      await replaceWithStartingCatalogue(transaction, data.categories, data.products, data.variants);
      await replaceWithStartingAccounts(transaction, data.accounts);
      return refs;
    },
    { timeLimitMs: RESET_TIME_LIMIT_MS },
  );
  if (pendingReferences.length > 0) {
    await expireStripePaymentPages(pendingReferences);
  }
}
