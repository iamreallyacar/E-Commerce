import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        // scripts/ holds the trace check's own tests, which check the tooling rather than the store.
        test: { name: "unit", include: ["src/**/*.test.ts", "scripts/**/*.test.ts"] },
      },
      {
        extends: true,
        // Integration tests share one real database, so files run one at a time.
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          fileParallelism: false,
          globalSetup: ["tests/support/integration-database.ts"],
          setupFiles: ["tests/support/integration-settings.ts"],
        },
      },
    ],
  },
});
