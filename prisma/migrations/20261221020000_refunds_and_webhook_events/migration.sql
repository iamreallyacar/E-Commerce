BEGIN;

ALTER TABLE "orders" DROP CONSTRAINT "orders_status_check";
ALTER TABLE "orders"
  ADD CONSTRAINT "orders_status_check"
  CHECK ("status" IN ('pending', 'paid', 'refund_pending', 'refunded', 'shipped', 'delivered', 'cancelled'));

ALTER TABLE "orders"
  ADD COLUMN "payment_intent_id" TEXT,
  ADD COLUMN "refund_id" TEXT,
  ADD COLUMN "refunded_at" TIMESTAMPTZ;

CREATE TABLE "stripe_webhook_events" (
    "id" TEXT NOT NULL,
    "stripe_event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "order_number" TEXT,
    "summary" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "status" TEXT NOT NULL CHECK ("status" IN ('processed', 'ignored', 'failed')),
    "error" TEXT,
    "received_at" TIMESTAMPTZ NOT NULL,
    "processed_at" TIMESTAMPTZ,

    CONSTRAINT "stripe_webhook_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "stripe_webhook_events_stripe_event_id_key" ON "stripe_webhook_events"("stripe_event_id");
CREATE INDEX "stripe_webhook_events_received_at_idx" ON "stripe_webhook_events"("received_at" DESC);

COMMIT;
