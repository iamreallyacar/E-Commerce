import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  addVariant,
  adjustVariantStockForStaff,
  browseProducts,
  categoryById,
  listCategories,
  lowStockVariantsForStaff,
  productForPage,
  setVariantOnSale,
  updateVariant,
  variantLedgerForStaff,
} from "@/catalogue";
import { addToCart, customerCart } from "@/cart";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase, inTransaction } from "@/environment";
import { holdUnits, sellHeldUnits } from "@/stock";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

describe("V2 Slice 1: Product Variants, Per-Variant Holds & Inventory Ledger", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("shows 'from ¥X' and combined availability on product list, and lets customers inspect on-sale variants", async () => {
    const page = await browseProducts({ search: "Fuji 2-Person Dome Tent" }, null);
    expect(page.products).toHaveLength(1);
    expect(page.products[0]).toMatchObject({
      id: "prod-fuji-dome-tent",
      minPrice: 38500,
      hasMultiplePrices: true,
      available: 12,
      variantCount: 3,
    });

    const detail = await productForPage("prod-fuji-dome-tent", null);
    expect(detail.ok).toBe(true);
    if (!detail.ok) return;
    expect(detail.product.variants.map((v) => v.sku)).toEqual([
      "HCS-TENT-2P-OLV",
      "HCS-TENT-2P-SND",
      "HCS-TENT-3P-OLV",
    ]);

    await setVariantOnSale("var-fuji-dome-3p-olive", false);
    const afterOffSale = await browseProducts({ search: "Fuji 2-Person Dome Tent" }, null);
    expect(afterOffSale.products[0]).toMatchObject({
      minPrice: 38500,
      hasMultiplePrices: false,
      available: 8,
      variantCount: 2,
    });
  });

  it("operates cart and stock holds independently per variant of the same product", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    await addToCart(DEMO_CUSTOMER.id, "var-titanium-mug-600", 2);

    const cart = await customerCart(DEMO_CUSTOMER.id);
    expect(cart.lines).toHaveLength(2);
    expect(cart.lines[0]).toMatchObject({
      variantId: TITANIUM_MUG.id,
      sku: "HCS-MUG-450",
      variantLabel: "450ml / Raw Titanium",
      price: 2400,
      quantity: 1,
    });
    expect(cart.lines[1]).toMatchObject({
      variantId: "var-titanium-mug-600",
      sku: "HCS-MUG-600",
      variantLabel: "600ml / Raw Titanium",
      price: 2900,
      quantity: 2,
    });
    expect(cart.subtotal).toBe(2400 + 2900 * 2);

    await inTransaction(
      (tx) => holdUnits(tx, "order-var-hold", DEMO_CUSTOMER.id, [{ variantId: TITANIUM_MUG.id, units: 10 }]),
      { timeLimitMs: 5_000 },
    );

    const detail = await productForPage(TITANIUM_MUG.id, "other-customer");
    expect(detail.ok).toBe(true);
    if (!detail.ok) return;
    expect(detail.product.variants[0]?.available).toBe(0);
    expect(detail.product.variants[1]?.available).toBe(7);

    await inTransaction((tx) => sellHeldUnits(tx, "order-var-hold"), { timeLimitMs: 5_000 });
    const ledger = await variantLedgerForStaff(TITANIUM_MUG.id);
    expect(ledger?.entries[0]).toMatchObject({
      kind: "sale",
      change: -10,
      balanceAfter: 0,
      orderId: "order-var-hold",
    });
    expect(ledger?.entries[1]).toMatchObject({
      kind: "seed",
      change: 10,
      balanceAfter: 10,
    });
  });

  it("manages variants, enforces case-insensitive SKU uniqueness, records staff adjustments, and lists low-stock variants", async () => {
    const added = await addVariant(TITANIUM_MUG.id, {
      sku: "HCS-MUG-750",
      label: "750ml / Matte",
      price: 3400,
      stock: 3,
      onSale: true,
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const dup = await updateVariant(added.variantId, {
      sku: "hcs-mug-450",
      label: "750ml / Matte",
      price: 3400,
      onSale: true,
    });
    expect(dup).toMatchObject({
      ok: false,
      refusal: "validation",
      errors: { sku: expect.any(String) as string },
    });

    const adjusted = await adjustVariantStockForStaff(added.variantId, 4, "Found extra unit");
    expect(adjusted).toEqual({ ok: true });

    const ledger = await variantLedgerForStaff(added.variantId);
    expect(ledger?.inStock).toBe(4);
    expect(ledger?.entries.map((e) => ({ kind: e.kind, change: e.change, balanceAfter: e.balanceAfter }))).toEqual([
      { kind: "staff_adjustment", change: 1, balanceAfter: 4 },
      { kind: "staff_adjustment", change: 3, balanceAfter: 3 },
    ]);

    const lowStock = await lowStockVariantsForStaff(5);
    expect(lowStock.some((v) => v.variantId === added.variantId && v.inStock === 4)).toBe(true);
    expect(lowStock.some((v) => v.variantId === "var-fuji-dome-2p-sand" && v.inStock === 2)).toBe(true);

    await database().productVariant.update({ where: { id: added.variantId }, data: { onSale: false } });
    const lowStockAfterOffSale = await lowStockVariantsForStaff(5);
    expect(lowStockAfterOffSale.some((v) => v.variantId === added.variantId)).toBe(false);
  });

  it("returns inventory ledger entries in deterministic newest-first order across rapid adjustments", async () => {
    const added = await addVariant(TITANIUM_MUG.id, {
      sku: "HCS-MUG-SEQ",
      label: "Sequence Test",
      price: 2500,
      stock: 10,
      onSale: true,
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    for (let next = 11; next <= 18; next++) {
      const outcome = await adjustVariantStockForStaff(added.variantId, next, `Step ${String(next)}`);
      expect(outcome).toEqual({ ok: true });
    }

    const ledger = await variantLedgerForStaff(added.variantId);
    expect(ledger?.entries.map((e) => e.balanceAfter)).toEqual([18, 17, 16, 15, 14, 13, 12, 11, 10]);
  });

  it("excludes products whose variants are all off-sale from category onSaleCount", async () => {
    const product = await database().product.findUniqueOrThrow({
      where: { id: TITANIUM_MUG.id },
      select: { categoryId: true },
    });
    const beforeCategory = await categoryById(product.categoryId);
    const beforeListed = (await listCategories()).find((c) => c.id === product.categoryId);
    expect(beforeCategory?.onSaleCount).toBeGreaterThan(0);
    expect(beforeListed?.onSaleCount).toBe(beforeCategory?.onSaleCount);

    await database().productVariant.updateMany({
      where: { productId: TITANIUM_MUG.id },
      data: { onSale: false },
    });

    const afterCategory = await categoryById(product.categoryId);
    const afterListed = (await listCategories()).find((c) => c.id === product.categoryId);
    expect(afterCategory?.onSaleCount).toBe((beforeCategory?.onSaleCount ?? 0) - 1);
    expect(afterListed?.onSaleCount).toBe(afterCategory?.onSaleCount);
  });
});
