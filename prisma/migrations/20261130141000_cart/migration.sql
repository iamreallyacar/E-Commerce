-- Wrapped in one transaction by hand, so a failure leaves nothing applied (MODULES/environment.md).
BEGIN;

-- CreateTable
CREATE TABLE "cart_line" (
    "customer_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL CHECK ("quantity" >= 1),
    "added_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "cart_line_pkey" PRIMARY KEY ("customer_id","product_id")
);

COMMIT;
