import { execFileSync } from "node:child_process";

const DEFAULT_INTEGRATION_TEST_DATABASE_URL = "postgresql://hcs:hcs-local-only@127.0.0.1:54329/hcs_test";
export const INTEGRATION_TEST_DATABASE_URL = process.env.INTEGRATION_TEST_DATABASE_URL ?? DEFAULT_INTEGRATION_TEST_DATABASE_URL;

export default function migrateIntegrationTestDatabase(): void {
  try {
    execFileSync("npx", ["prisma", "migrate", "deploy"], {
      env: { ...process.env, DATABASE_URL: INTEGRATION_TEST_DATABASE_URL },
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    const output = error instanceof Error && "stdout" in error ? `${String(error.stdout)}${"stderr" in error ? String(error.stderr) : ""}` : "";
    throw new Error(`Migrating the integration test database failed:\n${output}`, { cause: error });
  }
}
