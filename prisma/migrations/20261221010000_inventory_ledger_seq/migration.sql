ALTER TABLE "inventory_ledger" ADD COLUMN "seq" SERIAL NOT NULL;
DROP INDEX IF EXISTS "inventory_ledger_variant_id_created_at_idx";
CREATE INDEX "inventory_ledger_variant_id_seq_idx" ON "inventory_ledger"("variant_id", "seq");
