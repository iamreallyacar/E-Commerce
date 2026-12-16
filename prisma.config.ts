import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const directDatabaseUrl = process.env.DIRECT_DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema",
  migrations: { path: "prisma/migrations" },
  datasource: { url: directDatabaseUrl !== undefined && directDatabaseUrl !== "" ? directDatabaseUrl : process.env.DATABASE_URL },
});
