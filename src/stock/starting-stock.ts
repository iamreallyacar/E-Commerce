import crypto from "node:crypto";
import { now, type DatabaseClient } from "@/environment";

export interface StartingStock {
  variantId: string;
  units: number;
}

export async function replaceWithStartingStock(transaction: DatabaseClient, stock: StartingStock[]): Promise<void> {
  await transaction.hold.deleteMany();
  await transaction.inventoryLedgerEntry.deleteMany();
  await transaction.stock.deleteMany();
  await transaction.stock.createMany({ data: stock });
  const timestamp = now();
  await transaction.inventoryLedgerEntry.createMany({
    data: stock.map((entry) => ({
      id: crypto.randomUUID(),
      variantId: entry.variantId,
      change: entry.units,
      balanceAfter: entry.units,
      kind: "seed",
      orderId: null,
      reason: "Initial demo seed",
      createdAt: timestamp,
    })),
  });
}
