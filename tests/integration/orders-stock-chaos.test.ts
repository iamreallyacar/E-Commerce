import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, inTransaction } from "@/environment";
import {
  advanceOrderStatus,
  expirePendingOrders,
  ordersForCustomer,
  PAYMENT_HOLD_MS,
  salesOverview,
} from "@/orders";
import { holdUnits, ledgerForVariant, refundRestockUnits, releaseHeldUnits, sellHeldUnits, setVariantStock } from "@/stock";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("Orders & Stock deterministic-seed chaos/fuzz invariants", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("cancels expired pending orders at 30 minutes but never cancels an order paid at minute 29", async () => {
    const db = database();
    const baseTime = new Date("2026-06-01T10:00:00.000Z");
    const paidOrderId = randomUUID();
    const unpaidOrderId = randomUUID();

    await inTransaction(
      async (tx) => {
        await tx.order.createMany({
          data: [
            {
              id: paidOrderId,
              number: "HCS-PAID-29",
              customerId: DEMO_CUSTOMER.id,
              customerName: DEMO_CUSTOMER.name,
              shipPostcode: "401-0301",
              shipPrefecture: "Yamanashi",
              shipCity: "Fujikawaguchiko",
              shipStreet: "Funatsu 1",
              shipBuilding: null,
              total: 2400,
              status: "pending",
              paymentPageReference: "cs_test_paid_29",
              startedAt: baseTime,
              paidAt: null,
            },
            {
              id: unpaidOrderId,
              number: "HCS-UNPAID-30",
              customerId: DEMO_CUSTOMER.id,
              customerName: DEMO_CUSTOMER.name,
              shipPostcode: "401-0301",
              shipPrefecture: "Yamanashi",
              shipCity: "Fujikawaguchiko",
              shipStreet: "Funatsu 1",
              shipBuilding: null,
              total: 2400,
              status: "pending",
              paymentPageReference: "cs_test_unpaid_30",
              startedAt: baseTime,
              paidAt: null,
            },
          ],
        });
        await holdUnits(tx, paidOrderId, DEMO_CUSTOMER.id, [{ variantId: TITANIUM_MUG.id, units: 1 }]);
        await holdUnits(tx, unpaidOrderId, DEMO_CUSTOMER.id, [{ variantId: TITANIUM_MUG.id, units: 2 }]);
      },
      { timeLimitMs: 5_000 },
    );

    await inTransaction(
      async (tx) => {
        await tx.order.update({
          where: { id: paidOrderId },
          data: { status: "paid", paidAt: new Date(baseTime.getTime() + 29 * 60 * 1000) },
        });
        await sellHeldUnits(tx, paidOrderId);
      },
      { timeLimitMs: 5_000 },
    );

    const expiredCount = await expirePendingOrders(new Date(baseTime.getTime() + PAYMENT_HOLD_MS));
    expect(expiredCount).toBe(1);

    const paidRow = await db.order.findUniqueOrThrow({ where: { id: paidOrderId } });
    const unpaidRow = await db.order.findUniqueOrThrow({ where: { id: unpaidOrderId } });
    expect(paidRow.status).toBe("paid");
    expect(unpaidRow.status).toBe("cancelled");

    const remainingHolds = await db.hold.findMany({ where: { variantId: TITANIUM_MUG.id } });
    expect(remainingHolds).toHaveLength(0);
  });

  it("maintains all stock, hold, status, and revenue invariants under seeded chaos operations", async () => {
    const rand = mulberry32(20261218);
    const db = database();
    const variantId = TITANIUM_MUG.id;
    let clockMs = Date.parse("2026-06-01T12:00:00.000Z");
    const orderNumbers: string[] = [];

    for (let step = 0; step < 30; step++) {
      clockMs += Math.floor(rand() * 12 * 60 * 1000);
      const action = Math.floor(rand() * 5);

      if (action === 0) {
        const qty = 1 + Math.floor(rand() * 2);
        const orderId = randomUUID();
        const orderNumber = `HCS-FUZZ-${String(step)}`;
        await inTransaction(
          async (tx) => {
            const hold = await holdUnits(tx, orderId, DEMO_CUSTOMER.id, [{ variantId, units: qty }]);
            if (!hold.ok) {
              return;
            }
            await tx.order.create({
              data: {
                id: orderId,
                number: orderNumber,
                customerId: DEMO_CUSTOMER.id,
                customerName: DEMO_CUSTOMER.name,
                shipPostcode: "401-0301",
                shipPrefecture: "Yamanashi",
                shipCity: "Fujikawaguchiko",
                shipStreet: "Funatsu 1",
                shipBuilding: null,
                total: 2400 * qty,
                status: "pending",
                paymentPageReference: null,
                startedAt: new Date(clockMs),
                paidAt: null,
              },
            });
            orderNumbers.push(orderNumber);
          },
          { timeLimitMs: 5_000 },
        );
      } else if (action === 1 && orderNumbers.length > 0) {
        const target = orderNumbers[Math.floor(rand() * orderNumbers.length)];
        if (target === undefined) continue;
        await inTransaction(
          async (tx) => {
            const row = await tx.order.findUnique({ where: { number: target } });
            if (row !== null && row.status === "pending") {
              await tx.order.update({
                where: { id: row.id },
                data: { status: "paid", paidAt: new Date(clockMs) },
              });
              await sellHeldUnits(tx, row.id);
            }
          },
          { timeLimitMs: 5_000 },
        );
      } else if (action === 2) {
        await expirePendingOrders(new Date(clockMs));
      } else if (action === 3) {
        const targetStock = Math.floor(rand() * 8);
        await inTransaction(
          async (tx) => {
            const holdAgg = await tx.hold.aggregate({
              where: { variantId },
              _sum: { units: true },
            });
            const held = holdAgg._sum.units ?? 0;
            const outcome = await setVariantStock(tx, variantId, targetStock, `Fuzz adjust ${String(step)}`);
            if (targetStock < held) {
              expect(outcome).toEqual({ ok: false, refusal: "below-held", heldCount: held });
            } else {
              expect(outcome).toEqual({ ok: true });
            }
          },
          { timeLimitMs: 5_000 },
        );
      } else if (action === 4 && orderNumbers.length > 0) {
        const target = orderNumbers[Math.floor(rand() * orderNumbers.length)];
        if (target === undefined) continue;
        const nextStatus = rand() < 0.5 ? "shipped" : "delivered";
        const before = await db.order.findUniqueOrThrow({ where: { number: target } });
        const outcome = await advanceOrderStatus(target, nextStatus);
        const expectedAllowed =
          (before.status === "paid" && nextStatus === "shipped") ||
          (before.status === "shipped" && nextStatus === "delivered");
        expect(outcome.ok).toBe(expectedAllowed);
      }

      const stockRow = await db.stock.findUniqueOrThrow({ where: { variantId } });
      const holds = await db.hold.findMany({ where: { variantId } });
      const totalHeld = holds.reduce((sum, h) => sum + h.units, 0);
      expect(stockRow.units).toBeGreaterThanOrEqual(0);
      expect(totalHeld).toBeLessThanOrEqual(stockRow.units);

      const ledgerEntries = await ledgerForVariant(variantId, db);
      const ledgerSum = ledgerEntries.reduce((sum, entry) => sum + entry.change, 0);
      expect(ledgerSum).toBe(stockRow.units);
      expect(ledgerEntries[0]?.balanceAfter).toBe(stockRow.units);

      const allOrders = await db.order.findMany();
      const nonPendingIds = new Set(allOrders.filter((o) => o.status !== "pending").map((o) => o.id));
      for (const h of holds) {
        expect(nonPendingIds.has(h.orderId)).toBe(false);
      }
    }

    await inTransaction((tx) => refundRestockUnits(tx, "order-refund-check", [{ variantId, units: 2 }]), {
      timeLimitMs: 5_000,
    });
    const finalStock = await db.stock.findUniqueOrThrow({ where: { variantId } });
    const finalLedger = await ledgerForVariant(variantId, db);
    expect(finalLedger.reduce((sum, e) => sum + e.change, 0)).toBe(finalStock.units);
    expect(finalLedger[0]?.kind).toBe("refund_restock");

    const customerHistory = await ordersForCustomer(DEMO_CUSTOMER.id);
    for (const order of customerHistory) {
      expect(["paid", "shipped", "delivered"]).toContain(order.status);
    }

    const overview = await salesOverview();
    const countedOrders = await db.order.findMany({
      where: { status: { in: ["paid", "shipped", "delivered"] } },
    });
    expect(overview.orderCount).toBe(countedOrders.length);
    expect(overview.totalRevenue).toBe(countedOrders.reduce((sum, o) => sum + o.total, 0));

    await inTransaction(
      async (tx) => {
        await releaseHeldUnits(tx, "non-existent-order");
      },
      { timeLimitMs: 5_000 },
    );
  });
});
