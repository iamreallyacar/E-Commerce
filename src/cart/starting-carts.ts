import { now, type DatabaseClient } from "@/environment";

export interface StartingCartLine {
  productId: string;
  quantity: number;
}

export interface StartingCart {
  customerId: string;
  lines: StartingCartLine[];
}

/** Replaces every customer cart with Demo's starting carts inside Demo's reset transaction (CON-20). */
export async function replaceWithStartingCarts(transaction: DatabaseClient, carts: StartingCart[]): Promise<void> {
  await transaction.cartLine.deleteMany();
  const addedAt = now();
  const rows = carts.flatMap((cart) =>
    cart.lines.map((line) => ({
      customerId: cart.customerId,
      productId: line.productId,
      quantity: line.quantity,
      addedAt,
    })),
  );
  if (rows.length > 0) {
    await transaction.cartLine.createMany({ data: rows });
  }
}
