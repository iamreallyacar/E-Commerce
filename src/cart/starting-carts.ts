import { now, type DatabaseClient } from "@/environment";

export interface StartingCartLine {
  variantId: string;
  quantity: number;
}

export interface StartingCart {
  customerId: string;
  lines: StartingCartLine[];
}

export async function replaceWithStartingCarts(transaction: DatabaseClient, carts: StartingCart[]): Promise<void> {
  await transaction.cartLine.deleteMany();
  const addedAt = now();
  const rows = carts.flatMap((cart) =>
    cart.lines.map((line) => ({
      customerId: cart.customerId,
      variantId: line.variantId,
      quantity: line.quantity,
      addedAt,
    })),
  );
  if (rows.length > 0) {
    await transaction.cartLine.createMany({ data: rows });
  }
}
