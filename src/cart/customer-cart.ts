import { productsForCart } from "@/catalogue";
import { database, inTransaction, now, type DatabaseClient } from "@/environment";
import { availableToCustomer } from "@/stock";
import { checkCart, type CheckedCart } from "./checking";

const ADD_TIME_LIMIT_MS = 5_000;

export type AddOutcome =
  | { ok: true; cart: CheckedCart }
  | { ok: false; refusal: "only-available"; available: number }
  | { ok: false; refusal: "no-longer-available" };

async function readCheckedCart(db: DatabaseClient, customerId: string): Promise<CheckedCart> {
  const lines = await db.cartLine.findMany({
    where: { customerId },
    orderBy: [{ addedAt: "asc" }, { productId: "asc" }],
    select: { productId: true, quantity: true },
  });
  if (lines.length === 0) {
    return { lines: [], subtotal: 0, canCheckOut: false };
  }
  const productIds = lines.map((line) => line.productId);
  const [products, available] = await Promise.all([
    productsForCart(db, productIds),
    availableToCustomer(db, productIds, customerId, { lock: false }),
  ]);
  return checkCart(lines, products, available);
}

/** Adds quantity of a product to a customer's cart under a stock lock (CON-5). */
export async function addToCart(customerId: string, productId: string, quantity: number): Promise<AddOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error(`Invalid cart quantity: ${String(quantity)}`);
  }

  return inTransaction(
    async (transaction) => {
      const availableMap = await availableToCustomer(transaction, [productId], customerId, { lock: true });
      const productsMap = await productsForCart(transaction, [productId]);
      const product = productsMap.get(productId);
      if (product === undefined) {
        throw new Error(`Missing product details for ${productId}`);
      }
      if (!product.exists || !product.onSale) {
        return { ok: false, refusal: "no-longer-available" };
      }
      const available = availableMap.get(productId);
      if (available === undefined) {
        throw new Error(`Missing available count for ${productId}`);
      }

      const existing = await transaction.cartLine.findUnique({
        where: { customerId_productId: { customerId, productId } },
      });
      const nextQuantity = (existing?.quantity ?? 0) + quantity;
      if (nextQuantity > available) {
        return { ok: false, refusal: "only-available", available };
      }

      if (existing === null) {
        await transaction.cartLine.create({
          data: { customerId, productId, quantity, addedAt: now() },
        });
      } else {
        await transaction.cartLine.update({
          where: { customerId_productId: { customerId, productId } },
          data: { quantity: nextQuantity },
        });
      }

      return { ok: true, cart: await readCheckedCart(transaction, customerId) };
    },
    { timeLimitMs: ADD_TIME_LIMIT_MS },
  );
}

/** Shows a customer's cart checked against current prices and availability (CON-5). */
export async function customerCart(customerId: string): Promise<CheckedCart> {
  return readCheckedCart(database(), customerId);
}

/** Reads a customer's cart inside Orders' transaction, locking its products as in CON-9 (CON-10). */
export async function cartForPaying(transaction: DatabaseClient, customerId: string): Promise<CheckedCart> {
  const lines = await transaction.cartLine.findMany({
    where: { customerId },
    orderBy: [{ addedAt: "asc" }, { productId: "asc" }],
    select: { productId: true, quantity: true },
  });
  if (lines.length === 0) {
    return { lines: [], subtotal: 0, canCheckOut: false };
  }
  const productIds = lines.map((line) => line.productId);
  const available = await availableToCustomer(transaction, productIds, customerId, { lock: true });
  const products = await productsForCart(transaction, productIds);
  return checkCart(lines, products, available);
}

/** Empties a customer's cart inside Orders' transaction (CON-10). */
export async function emptyCart(transaction: DatabaseClient, customerId: string): Promise<void> {
  await transaction.cartLine.deleteMany({ where: { customerId } });
}
