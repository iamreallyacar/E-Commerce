-- Wrapped in one transaction by hand, so a failure leaves nothing applied (MODULES/environment.md).
BEGIN;

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" TEXT NOT NULL CHECK ("role" IN ('customer', 'staff')),
    "saved_postcode" TEXT,
    "saved_prefecture" TEXT,
    "saved_city" TEXT,
    "saved_street" TEXT,
    "saved_building" TEXT,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id"),
    -- A saved address is whole, with or without its building and room, or not there at all.
    CONSTRAINT "account_saved_address_whole" CHECK (
        ("saved_postcode" IS NOT NULL AND "saved_prefecture" IS NOT NULL AND "saved_city" IS NOT NULL AND "saved_street" IS NOT NULL)
        OR ("saved_postcode" IS NULL AND "saved_prefecture" IS NULL AND "saved_city" IS NULL AND "saved_street" IS NULL AND "saved_building" IS NULL)
    )
);

-- CreateTable
CREATE TABLE "login" (
    "token_hash" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "ends_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "login_pkey" PRIMARY KEY ("token_hash")
);

-- CreateIndex
CREATE UNIQUE INDEX "account_email_key" ON "account"("email");

-- AddForeignKey
ALTER TABLE "login" ADD CONSTRAINT "login_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
