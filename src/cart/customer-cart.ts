import { productsForCart } from "@/catalogue";
import { database, inTransaction, now, type DatabaseClient } from "@/environment";
import { availableToCustomer } from "@/stock";
import { checkCart, type CheckedCart } from "./checking";

const ADD_TIME_LIMIT_MS = 5_000;
const MAX_CART_QUANTITY = 2_147_483_647;

export type AddOutcome =
  | { ok: true; cart: CheckedCart }
  | { ok: false; refusal: "only-available"; available: number }
  | { ok: false; refusal: "no-longer-available" };

export type UpdateQuantityOutcome =
  | { ok: true; cart: CheckedCart }
  | { ok: false; refusal: "invalid-quantity" }
  | { ok: false; refusal: "only-available"; available: number }
  | { ok: false; refusal: "no-longer-available" }
  | { ok: false; refusal: "not-in-cart" };

export interface CartLineInput {
  productId: string;
  quantity: number;
}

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

export async function customerCart(customerId: string): Promise<CheckedCart> {
  return readCheckedCart(database(), customerId);
}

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

export async function updateCartQuantity(
  customerId: string,
  productId: string,
  quantity: number,
): Promise<UpdateQuantityOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, refusal: "invalid-quantity" };
  }

  return inTransaction(
    async (transaction) => {
      const existing = await transaction.cartLine.findUnique({
        where: { customerId_productId: { customerId, productId } },
      });
      if (existing === null) {
        return { ok: false, refusal: "not-in-cart" };
      }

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
      if (quantity > available) {
        return { ok: false, refusal: "only-available", available };
      }

      await transaction.cartLine.update({
        where: { customerId_productId: { customerId, productId } },
        data: { quantity },
      });

      return { ok: true, cart: await readCheckedCart(transaction, customerId) };
    },
    { timeLimitMs: ADD_TIME_LIMIT_MS },
  );
}

export async function removeFromCart(customerId: string, productId: string): Promise<CheckedCart> {
  return inTransaction(
    async (transaction) => {
      await transaction.cartLine.deleteMany({
        where: { customerId, productId },
      });
      return readCheckedCart(transaction, customerId);
    },
    { timeLimitMs: ADD_TIME_LIMIT_MS },
  );
}

export async function mergeVisitorCart(customerId: string, lines: CartLineInput[]): Promise<CheckedCart> {
  const merged = new Map<string, number>();
  for (const line of lines) {
    if (line.productId.trim() === "" || !Number.isInteger(line.quantity) || line.quantity < 1) {
      continue;
    }
    const clamped = Math.min(MAX_CART_QUANTITY, line.quantity);
    merged.set(line.productId, Math.min(MAX_CART_QUANTITY, (merged.get(line.productId) ?? 0) + clamped));
  }
  if (merged.size === 0) {
    return customerCart(customerId);
  }

  return inTransaction(
    async (transaction) => {
      const existingLines = await transaction.cartLine.findMany({
        where: { customerId, productId: { in: [...merged.keys()] } },
      });
      const existingByProduct = new Map(existingLines.map((row) => [row.productId, row.quantity]));
      const addedAt = now();

      for (const [productId, quantity] of merged) {
        const current = existingByProduct.get(productId);
        if (current === undefined) {
          await transaction.cartLine.create({
            data: { customerId, productId, quantity, addedAt },
          });
        } else {
          await transaction.cartLine.update({
            where: { customerId_productId: { customerId, productId } },
            data: { quantity: Math.min(MAX_CART_QUANTITY, current + quantity) },
          });
        }
      }

      return readCheckedCart(transaction, customerId);
    },
    { timeLimitMs: ADD_TIME_LIMIT_MS },
  );
}

export async function emptyCart(transaction: DatabaseClient, customerId: string): Promise<void> {
  await transaction.cartLine.deleteMany({ where: { customerId } });
}
