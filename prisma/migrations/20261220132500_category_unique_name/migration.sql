BEGIN;

CREATE UNIQUE INDEX "category_lower_name_key" ON "category" (LOWER("name"));

COMMIT;
