CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS product_name_trgm_idx ON "product" USING GIN ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS product_description_trgm_idx ON "product" USING GIN ("description" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS category_name_trgm_idx ON "category" USING GIN ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS product_variant_sku_trgm_idx ON "product_variant" USING GIN ("sku" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS product_variant_label_trgm_idx ON "product_variant" USING GIN ("label" gin_trgm_ops);
