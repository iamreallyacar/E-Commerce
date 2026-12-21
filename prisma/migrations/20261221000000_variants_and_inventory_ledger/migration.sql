-- Create product_variant table
CREATE TABLE "product_variant" (
  "id" TEXT NOT NULL,
  "product_id" TEXT NOT NULL,
  "sku" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "price" INTEGER NOT NULL,
  "on_sale" BOOLEAN NOT NULL,
  "position" INTEGER NOT NULL,

  CONSTRAINT "product_variant_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_variant_price_check" CHECK ("price" >= 50),
  CONSTRAINT "product_variant_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "product_variant_product_id_idx" ON "product_variant"("product_id");
CREATE UNIQUE INDEX "product_variant_sku_lower_idx" ON "product_variant"(LOWER("sku"));

-- Backfill one default variant per existing product
INSERT INTO "product_variant" ("id", "product_id", "sku", "label", "price", "on_sale", "position")
SELECT "id", "id", UPPER("id"), 'Standard', "price", "on_sale", 0
FROM "product";

-- Drop price from product (now lives on product_variant)
ALTER TABLE "product" DROP COLUMN "price";

-- Switch stock and hold from product_id to variant_id
ALTER TABLE "stock" RENAME COLUMN "product_id" TO "variant_id";
ALTER TABLE "hold" RENAME COLUMN "product_id" TO "variant_id";

-- Create immutable inventory_ledger table
CREATE TABLE "inventory_ledger" (
  "id" TEXT NOT NULL,
  "variant_id" TEXT NOT NULL,
  "change" INTEGER NOT NULL,
  "balance_after" INTEGER NOT NULL,
  "kind" TEXT NOT NULL,
  "order_id" TEXT,
  "reason" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "inventory_ledger_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "inventory_ledger_balance_after_check" CHECK ("balance_after" >= 0),
  CONSTRAINT "inventory_ledger_kind_check" CHECK ("kind" IN ('seed', 'sale', 'refund_restock', 'staff_adjustment'))
);

CREATE INDEX "inventory_ledger_variant_id_created_at_idx" ON "inventory_ledger"("variant_id", "created_at");

-- Switch cart_line from product_id to variant_id
ALTER TABLE "cart_line" RENAME COLUMN "product_id" TO "variant_id";

-- Add variant snapshot columns to order_line
ALTER TABLE "order_line" ADD COLUMN "variant_id" TEXT NOT NULL DEFAULT '';
ALTER TABLE "order_line" ADD COLUMN "variant_label" TEXT NOT NULL DEFAULT 'Standard';
ALTER TABLE "order_line" ADD COLUMN "sku" TEXT NOT NULL DEFAULT '';

UPDATE "order_line"
SET "variant_id" = "product_id",
    "sku" = UPPER("product_id");

ALTER TABLE "order_line" ALTER COLUMN "variant_id" DROP DEFAULT;
ALTER TABLE "order_line" ALTER COLUMN "variant_label" DROP DEFAULT;
ALTER TABLE "order_line" ALTER COLUMN "sku" DROP DEFAULT;
