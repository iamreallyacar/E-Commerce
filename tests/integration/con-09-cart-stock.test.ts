import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, inTransaction } from "@/environment";
import { availableToCustomer } from "@/stock";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

describe("CON-9 Cart → Stock", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("asking for the starting product for the demo customer returns its available count", async () => {
    const available = await availableToCustomer(database(), [TITANIUM_MUG.id], DEMO_CUSTOMER.id, { lock: false });
    expect(available.get(TITANIUM_MUG.id)).toBe(TITANIUM_MUG.stock);
  });

  it("asking inside a transaction with locking makes a second transaction asking with locking for the same product wait until the first ends", async () => {
    let signalLockAcquired!: () => void;
    const lockAcquired = new Promise<void>((resolve) => {
      signalLockAcquired = resolve;
    });
    let releaseFirst!: () => void;
    const firstHold = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const firstTransaction = inTransaction(
      async (tx1) => {
        const counts = await availableToCustomer(tx1, [TITANIUM_MUG.id], DEMO_CUSTOMER.id, { lock: true });
        signalLockAcquired();
        await firstHold;
        return counts.get(TITANIUM_MUG.id);
      },
      { timeLimitMs: 5_000 },
    );

    await lockAcquired;
    await expect(
      inTransaction(
        async (tx2) => {
          await tx2.$executeRaw`SET LOCAL lock_timeout = '50ms'`;
          return availableToCustomer(tx2, [TITANIUM_MUG.id], DEMO_CUSTOMER.id, { lock: true });
        },
        { timeLimitMs: 5_000 },
      ),
    ).rejects.toThrow();

    releaseFirst();
    const firstResult = await firstTransaction;
    const secondResult = await inTransaction(
      async (tx3) => {
        const counts = await availableToCustomer(tx3, [TITANIUM_MUG.id], DEMO_CUSTOMER.id, { lock: true });
        return counts.get(TITANIUM_MUG.id);
      },
      { timeLimitMs: 5_000 },
    );
    expect(firstResult).toBe(TITANIUM_MUG.stock);
    expect(secondResult).toBe(TITANIUM_MUG.stock);
  });
});
