import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  addVariant,
  adjustVariantStockForStaff,
  createCategory,
  createProduct,
  deleteCategory,
  lowStockVariantsForStaff,
  renameCategory,
  setProductOnSale,
  variantLedgerForStaff,
} from "@/catalogue";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, inTransaction } from "@/environment";
import { allOrdersForStaff, advanceOrderStatus, orderForStaff, salesOverview } from "@/orders";
import { holdUnits } from "@/stock";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

describe("Staff Tools integration", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("manages categories with case-insensitive uniqueness and refuses deleting categories with products (including off-sale)", async () => {
    const created = await createCategory("Camp Stoves");
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const duplicate = await createCategory("camp stoves");
    expect(duplicate).toEqual({ ok: false, refusal: "name-in-use" });

    const renamed = await renameCategory(created.categoryId, "Portable Stoves");
    expect(renamed.ok).toBe(true);

    const product = await createProduct({
      name: "Mini Burner",
      description: "Compact stove",
      categoryId: created.categoryId,
      sku: "HCS-MINI-BURNER",
      variantLabel: "Standard",
      price: 3200,
      stock: 4,
      pictures: [],
      onSale: false,
    });
    expect(product.ok).toBe(true);

    const refusedDelete = await deleteCategory(created.categoryId);
    expect(refusedDelete).toEqual({ ok: false, refusal: "has-products" });

    const emptyCategory = await createCategory("Temporary Gear");
    expect(emptyCategory.ok).toBe(true);
    if (!emptyCategory.ok) return;
    const deleted = await deleteCategory(emptyCategory.categoryId);
    expect(deleted.ok).toBe(true);
  });

  it("validates product price >= ¥50, refuses stock below held count, and toggles on/off sale", async () => {
    const categories = await database().category.findMany({ take: 1 });
    const categoryId = categories[0]?.id;
    expect(categoryId).toBeDefined();
    if (categoryId === undefined) return;

    const tooCheap = await createProduct({
      name: "Cheap Peg",
      description: "Too cheap",
      categoryId,
      sku: "HCS-CHEAP-PEG",
      variantLabel: "Standard",
      price: 49,
      stock: 10,
      pictures: [],
      onSale: true,
    });
    expect(tooCheap.ok).toBe(false);
    if (!tooCheap.ok && tooCheap.refusal === "validation") {
      expect(tooCheap.errors.price).toBeDefined();
    }

    const overflow = await createProduct({
      name: "Overflow Tent",
      description: "Exceeds INT4",
      categoryId,
      sku: "HCS-OVERFLOW-TENT",
      variantLabel: "Standard",
      price: 9_999_999_999,
      stock: 9_999_999_999,
      pictures: [],
      onSale: true,
    });
    expect(overflow.ok).toBe(false);
    if (!overflow.ok && overflow.refusal === "validation") {
      expect(overflow.errors.price).toBeDefined();
      expect(overflow.errors.stock).toBeDefined();
    }

    await inTransaction(
      (tx) => holdUnits(tx, "hold-test-order", DEMO_CUSTOMER.id, [{ variantId: TITANIUM_MUG.id, units: 2 }]),
      { timeLimitMs: 5_000 },
    );

    const belowHeld = await adjustVariantStockForStaff(TITANIUM_MUG.id, 1, "Cycle count");
    expect(belowHeld).toEqual({ ok: false, refusal: "below-held", heldCount: 2 });

    const missingReason = await adjustVariantStockForStaff(TITANIUM_MUG.id, 5, "   ");
    expect(missingReason).toEqual({ ok: false, refusal: "reason-required" });

    const adjusted = await adjustVariantStockForStaff(TITANIUM_MUG.id, 5, "Received restock");
    expect(adjusted).toEqual({ ok: true });

    const ledger = await variantLedgerForStaff(TITANIUM_MUG.id);
    expect(ledger?.entries[0]?.kind).toBe("staff_adjustment");
    expect(ledger?.entries[0]?.reason).toBe("Received restock");
    expect(ledger?.entries[0]?.balanceAfter).toBe(5);

    const dupSku = await addVariant(TITANIUM_MUG.id, {
      sku: "hcs-mug-450",
      label: "Duplicate SKU",
      price: 2400,
      stock: 3,
      onSale: true,
    });
    expect(dupSku.ok).toBe(false);
    if (!dupSku.ok && dupSku.refusal === "validation") {
      expect(dupSku.errors.sku).toBeDefined();
    }

    const offSale = await setProductOnSale(TITANIUM_MUG.id, false);
    expect(offSale).toEqual({ ok: true });
    const backOnSale = await setProductOnSale(TITANIUM_MUG.id, true);
    expect(backOnSale).toEqual({ ok: true });
  });

  it("lists orders newest first, filters by status, advances status one step at a time, and computes overview", async () => {
    const db = database();
    await db.order.create({
      data: {
        id: "staff-order-1",
        number: "HCS-STAFF-001",
        customerId: DEMO_CUSTOMER.id,
        customerName: DEMO_CUSTOMER.name,
        shipPostcode: "401-0301",
        shipPrefecture: "Yamanashi",
        shipCity: "Fujikawaguchiko",
        shipStreet: "Funatsu 1",
        shipBuilding: null,
        total: 4800,
        status: "paid",
        paymentPageReference: null,
        startedAt: new Date("2026-06-02T10:00:00.000Z"),
        paidAt: new Date("2026-06-02T10:01:00.000Z"),
      },
    });

    const paidOrders = await allOrdersForStaff("paid");
    expect(paidOrders.some((o) => o.number === "HCS-STAFF-001")).toBe(true);

    const detail = await orderForStaff("HCS-STAFF-001");
    expect(detail.ok).toBe(true);
    if (detail.ok) {
      expect(detail.order.customerEmail).toBe(DEMO_CUSTOMER.email);
    }

    expect(await advanceOrderStatus("HCS-STAFF-001", "delivered")).toEqual({
      ok: false,
      refusal: "invalid-transition",
    });

    expect(await advanceOrderStatus("HCS-STAFF-001", "shipped")).toEqual({ ok: true, status: "shipped" });
    expect(await advanceOrderStatus("HCS-STAFF-001", "delivered")).toEqual({ ok: true, status: "delivered" });
    expect(await advanceOrderStatus("HCS-STAFF-001", "delivered")).toEqual({
      ok: false,
      refusal: "invalid-transition",
    });

    const overview = await salesOverview();
    expect(overview.orderCount).toBeGreaterThanOrEqual(1);
    expect(overview.totalRevenue).toBeGreaterThanOrEqual(4800);

    const lowStock = await lowStockVariantsForStaff(5);
    expect(lowStock.length).toBeGreaterThanOrEqual(2);
    for (const item of lowStock) {
      expect(item.inStock).toBeLessThanOrEqual(5);
    }
  });

  it("rejects concurrent duplicate case-insensitive category creation and rename", async () => {
    const createResults = await Promise.all([
      createCategory("Tarps"),
      createCategory("tarps"),
    ]);
    const createOk = createResults.filter((result) => result.ok);
    const createRefused = createResults.filter((result) => !result.ok);
    expect(createOk).toHaveLength(1);
    expect(createRefused).toEqual([{ ok: false, refusal: "name-in-use" }]);

    const first = await createCategory("Alpha Gear");
    const second = await createCategory("Beta Gear");
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;

    const renameResults = await Promise.all([
      renameCategory(first.categoryId, "Gamma Gear"),
      renameCategory(second.categoryId, "gamma gear"),
    ]);
    const renameOk = renameResults.filter((result) => result.ok);
    const renameRefused = renameResults.filter((result) => !result.ok);
    expect(renameOk).toHaveLength(1);
    expect(renameRefused).toEqual([{ ok: false, refusal: "name-in-use" }]);
  });
});
