-- Wrapped in one transaction by hand, so a failure leaves nothing applied (MODULES/environment.md).
BEGIN;

-- CreateTable
CREATE TABLE "stock" (
    "product_id" TEXT NOT NULL,
    "units" INTEGER NOT NULL CHECK ("units" >= 0),

    CONSTRAINT "stock_pkey" PRIMARY KEY ("product_id")
);

-- CreateTable
CREATE TABLE "hold" (
    "order_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "units" INTEGER NOT NULL CHECK ("units" >= 1),

    CONSTRAINT "hold_pkey" PRIMARY KEY ("order_id","product_id")
);

-- CreateIndex
CREATE INDEX "hold_product_id_idx" ON "hold"("product_id");

COMMIT;
