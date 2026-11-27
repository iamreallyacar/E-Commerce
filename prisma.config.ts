import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Locally the settings come from .env; in CI and on Vercel they are already in the environment.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

// Migrations need a direct connection, since prisma migrate takes a session lock that a pooler such
// as Neon's doesn't keep; an empty value counts as unset, as it does for the store's own settings.
const directDatabaseUrl = process.env.DIRECT_DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema",
  migrations: { path: "prisma/migrations" },
  // process.env rather than Prisma's env(), which throws when the setting is missing, so prisma
  // generate works without settings; commands that need the database fail with Prisma's own message.
  datasource: { url: directDatabaseUrl !== undefined && directDatabaseUrl !== "" ? directDatabaseUrl : process.env.DATABASE_URL },
});
