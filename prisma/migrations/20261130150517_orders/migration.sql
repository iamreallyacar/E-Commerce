-- Wrapped in one transaction by hand, so a failure leaves nothing applied (MODULES/environment.md).
BEGIN;

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "ship_postcode" TEXT NOT NULL,
    "ship_prefecture" TEXT NOT NULL,
    "ship_city" TEXT NOT NULL,
    "ship_street" TEXT NOT NULL,
    "ship_building" TEXT,
    "total" INTEGER NOT NULL CHECK ("total" >= 50),
    "status" TEXT NOT NULL CHECK ("status" IN ('pending', 'paid', 'shipped', 'delivered', 'cancelled')),
    "payment_page_reference" TEXT,
    "started_at" TIMESTAMPTZ NOT NULL,
    "paid_at" TIMESTAMPTZ,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_line" (
    "order_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL CHECK ("position" >= 0),
    "product_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL CHECK ("quantity" >= 1),
    "price" INTEGER NOT NULL CHECK ("price" >= 50),

    CONSTRAINT "order_line_pkey" PRIMARY KEY ("order_id","position")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_number_key" ON "orders"("number");

-- AddForeignKey
ALTER TABLE "order_line" ADD CONSTRAINT "order_line_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
