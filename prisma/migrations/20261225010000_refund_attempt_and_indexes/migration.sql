BEGIN;

ALTER TABLE "orders" ADD COLUMN "refund_attempt" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "orders_status_started_at_idx" ON "orders"("status", "started_at");
CREATE INDEX "orders_customer_id_status_started_at_idx" ON "orders"("customer_id", "status", "started_at");
CREATE INDEX "orders_payment_intent_id_idx" ON "orders"("payment_intent_id");
CREATE INDEX "login_account_id_idx" ON "login"("account_id");

COMMIT;
