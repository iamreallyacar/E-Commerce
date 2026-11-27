import { execFileSync } from "node:child_process";

// Documented in TESTING.md, with INTEGRATION_TEST_DATABASE_URL to change it.
const DEFAULT_INTEGRATION_TEST_DATABASE_URL = "postgresql://hcs:hcs-local-only@127.0.0.1:54329/hcs_test";
export const INTEGRATION_TEST_DATABASE_URL = process.env.INTEGRATION_TEST_DATABASE_URL ?? DEFAULT_INTEGRATION_TEST_DATABASE_URL;

/** Vitest's global setup for integration tests: brings the test database up to the latest migration. */
export default function migrateIntegrationTestDatabase(): void {
  try {
    execFileSync("npx", ["prisma", "migrate", "deploy"], {
      // The setup file's settings don't reach this process, so the address is given here.
      env: { ...process.env, DATABASE_URL: INTEGRATION_TEST_DATABASE_URL },
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    const output = error instanceof Error && "stdout" in error ? `${String(error.stdout)}${"stderr" in error ? String(error.stderr) : ""}` : "";
    throw new Error(`Migrating the integration test database failed:\n${output}`, { cause: error });
  }
}
