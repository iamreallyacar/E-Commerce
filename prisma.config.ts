import { existsSync } from "node:fs";
import { defineConfig, env } from "prisma/config";

// Locally the settings come from .env; in CI and on Vercel they are already in the environment.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env("DATABASE_URL") },
});
