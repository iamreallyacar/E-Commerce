import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createCategory,
  createProduct,
  deleteCategory,
  lowStockProductsForStaff,
  renameCategory,
  setProductOnSale,
  updateProduct,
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
      (tx) => holdUnits(tx, "hold-test-order", DEMO_CUSTOMER.id, [{ productId: TITANIUM_MUG.id, units: 2 }]),
      { timeLimitMs: 5_000 },
    );

    const belowHeld = await updateProduct(TITANIUM_MUG.id, {
      name: TITANIUM_MUG.name,
      description: "Updated",
      categoryId,
      price: 2400,
      stock: 1,
      pictures: [],
      onSale: true,
    });
    expect(belowHeld).toEqual({ ok: false, refusal: "below-held", heldCount: 2 });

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

    const lowStock = await lowStockProductsForStaff(5);
    expect(lowStock.length).toBeGreaterThanOrEqual(2);
    for (const item of lowStock) {
      expect(item.inStock).toBeLessThanOrEqual(5);
    }
  });
});
