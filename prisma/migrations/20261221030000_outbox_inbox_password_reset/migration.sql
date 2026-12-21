ALTER TABLE "account"
ADD COLUMN "is_seeded_demo" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "password_reset_token" (
    "token_hash" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "used_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "password_reset_token_pkey" PRIMARY KEY ("token_hash"),
    CONSTRAINT "password_reset_token_account_id_fkey"
      FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "password_reset_token_account_id_idx" ON "password_reset_token"("account_id");

CREATE TABLE "outbox_email" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "recipient_email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body_text" TEXT NOT NULL,
    "links_json" TEXT NOT NULL DEFAULT '[]',
    "order_number" TEXT,
    "status" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL,
    "next_attempt_at" TIMESTAMPTZ NOT NULL,
    "sent_at" TIMESTAMPTZ,

    CONSTRAINT "outbox_email_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "outbox_email_kind_check" CHECK ("kind" IN ('order_confirmation', 'order_refund', 'password_reset')),
    CONSTRAINT "outbox_email_status_check" CHECK ("status" IN ('pending', 'sent', 'failed')),
    CONSTRAINT "outbox_email_attempts_check" CHECK ("attempts" >= 0),
    CONSTRAINT "outbox_email_max_attempts_check" CHECK ("max_attempts" >= 1)
);

CREATE INDEX "outbox_email_status_next_attempt_at_idx" ON "outbox_email"("status", "next_attempt_at");
CREATE INDEX "outbox_email_order_number_created_at_idx" ON "outbox_email"("order_number", "created_at" DESC);

CREATE TABLE "demo_inbox_message" (
    "id" TEXT NOT NULL,
    "outbox_email_id" TEXT NOT NULL,
    "recipient_email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body_text" TEXT NOT NULL,
    "links_json" TEXT NOT NULL DEFAULT '[]',
    "delivered_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "demo_inbox_message_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "demo_inbox_message_outbox_email_id_key" ON "demo_inbox_message"("outbox_email_id");
CREATE INDEX "demo_inbox_message_delivered_at_idx" ON "demo_inbox_message"("delivered_at" DESC);
CREATE INDEX "demo_inbox_message_recipient_email_delivered_at_idx" ON "demo_inbox_message"("recipient_email", "delivered_at" DESC);
