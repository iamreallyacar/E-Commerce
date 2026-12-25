import { variantsForCart } from "@/catalogue";
import { database, inTransaction, now, type DatabaseClient } from "@/environment";
import { availableToCustomer } from "@/stock";
import { checkVariantForCart } from "./availability";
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
  variantId: string;
  quantity: number;
}

async function readCheckedCart(db: DatabaseClient, customerId: string): Promise<CheckedCart> {
  const lines = await db.cartLine.findMany({
    where: { customerId },
    orderBy: [{ addedAt: "asc" }, { variantId: "asc" }],
    select: { variantId: true, quantity: true },
  });
  if (lines.length === 0) {
    return { lines: [], subtotal: 0, canCheckOut: false };
  }
  const variantIds = lines.map((line) => line.variantId);
  const [variants, available] = await Promise.all([
    variantsForCart(db, variantIds),
    availableToCustomer(db, variantIds, customerId, { lock: false }),
  ]);
  return checkCart(lines, variants, available);
}

export async function addToCart(customerId: string, variantId: string, quantity: number): Promise<AddOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error(`Invalid cart quantity: ${String(quantity)}`);
  }

  return inTransaction(
    async (transaction) => {
      const check = await checkVariantForCart(transaction, variantId, customerId, true);
      if (!check.ok) {
        return check;
      }
      const { available } = check;

      const existing = await transaction.cartLine.findUnique({
        where: { customerId_variantId: { customerId, variantId } },
      });
      const nextQuantity = (existing?.quantity ?? 0) + quantity;
      if (nextQuantity > available) {
        return { ok: false, refusal: "only-available", available };
      }

      if (existing === null) {
        await transaction.cartLine.create({
          data: { customerId, variantId, quantity, addedAt: now() },
        });
      } else {
        await transaction.cartLine.update({
          where: { customerId_variantId: { customerId, variantId } },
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
    orderBy: [{ addedAt: "asc" }, { variantId: "asc" }],
    select: { variantId: true, quantity: true },
  });
  if (lines.length === 0) {
    return { lines: [], subtotal: 0, canCheckOut: false };
  }
  const variantIds = lines.map((line) => line.variantId);
  const available = await availableToCustomer(transaction, variantIds, customerId, { lock: true });
  const variants = await variantsForCart(transaction, variantIds);
  return checkCart(lines, variants, available);
}

export async function updateCartQuantity(
  customerId: string,
  variantId: string,
  quantity: number,
): Promise<UpdateQuantityOutcome> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, refusal: "invalid-quantity" };
  }

  return inTransaction(
    async (transaction) => {
      const existing = await transaction.cartLine.findUnique({
        where: { customerId_variantId: { customerId, variantId } },
      });
      if (existing === null) {
        return { ok: false, refusal: "not-in-cart" };
      }

      const check = await checkVariantForCart(transaction, variantId, customerId, true);
      if (!check.ok) {
        return check;
      }
      const { available } = check;
      if (quantity > available) {
        return { ok: false, refusal: "only-available", available };
      }

      await transaction.cartLine.update({
        where: { customerId_variantId: { customerId, variantId } },
        data: { quantity },
      });

      return { ok: true, cart: await readCheckedCart(transaction, customerId) };
    },
    { timeLimitMs: ADD_TIME_LIMIT_MS },
  );
}

export async function removeFromCart(customerId: string, variantId: string): Promise<CheckedCart> {
  return inTransaction(
    async (transaction) => {
      await transaction.cartLine.deleteMany({
        where: { customerId, variantId },
      });
      return readCheckedCart(transaction, customerId);
    },
    { timeLimitMs: ADD_TIME_LIMIT_MS },
  );
}

export async function mergeVisitorCart(customerId: string, lines: CartLineInput[]): Promise<CheckedCart> {
  const merged = new Map<string, number>();
  for (const line of lines) {
    if (line.variantId.trim() === "" || !Number.isInteger(line.quantity) || line.quantity < 1) {
      continue;
    }
    const clamped = Math.min(MAX_CART_QUANTITY, line.quantity);
    merged.set(line.variantId, Math.min(MAX_CART_QUANTITY, (merged.get(line.variantId) ?? 0) + clamped));
  }
  if (merged.size === 0) {
    return customerCart(customerId);
  }

  return inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('cart:' || ${customerId}))`;
      const existingLines = await transaction.cartLine.findMany({
        where: { customerId, variantId: { in: [...merged.keys()] } },
      });
      const existingByVariant = new Map(existingLines.map((row) => [row.variantId, row.quantity]));
      const addedAt = now();

      for (const [variantId, quantity] of merged) {
        const current = existingByVariant.get(variantId);
        if (current === undefined) {
          await transaction.cartLine.create({
            data: { customerId, variantId, quantity, addedAt },
          });
        } else {
          await transaction.cartLine.update({
            where: { customerId_variantId: { customerId, variantId } },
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
