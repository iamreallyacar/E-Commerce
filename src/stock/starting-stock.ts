import type { DatabaseClient } from "@/environment";

export interface StartingStock {
  productId: string;
  units: number;
}

export async function replaceWithStartingStock(transaction: DatabaseClient, stock: StartingStock[]): Promise<void> {
  await transaction.hold.deleteMany();
  await transaction.stock.deleteMany();
  await transaction.stock.createMany({ data: stock });
}
