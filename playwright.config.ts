import { defineConfig, devices, type Project } from "@playwright/test";
import { SYSTEM_TEST_PORT, systemTestStoreSettings } from "./tests/support/system-settings";

const SCREEN_SIZES = {
  phone: { width: 360, height: 740 },
  laptop: { width: 1366, height: 768 },
} as const;

const BROWSERS = {
  chromium: devices["Desktop Chrome"],
  firefox: devices["Desktop Firefox"],
  webkit: devices["Desktop Safari"],
  msedge: { ...devices["Desktop Edge"], channel: "msedge" },
} as const;
type BrowserName = keyof typeof BROWSERS;

function isBrowserName(name: string): name is BrowserName {
  return Object.hasOwn(BROWSERS, name);
}

function browsersFromSetting(setting: string): BrowserName[] {
  return setting.split(",").map((rawName) => {
    const name = rawName.trim();
    if (!isBrowserName(name)) {
      throw new Error(`E2E_BROWSERS names "${name}", which is not one of ${Object.keys(BROWSERS).join(", ")}`);
    }
    return name;
  });
}

const COMMAND_TESTS = "**/*.command.spec.ts";
const LIVE_TESTS = "**/*.live.spec.ts";

const deployedStoreAddress = process.env.E2E_BASE_URL;
const testsDeployedStore = deployedStoreAddress !== undefined;
const localStoreAddress = `http://localhost:${String(SYSTEM_TEST_PORT)}`;

const browserProjects: Project[] = browsersFromSetting(process.env.E2E_BROWSERS ?? "chromium,firefox").flatMap((browser) =>
  Object.entries(SCREEN_SIZES).map(([sizeName, viewport]) => ({
    name: `${browser}-${sizeName}`,
    use: { ...BROWSERS[browser], viewport },
    ...(testsDeployedStore ? { testMatch: LIVE_TESTS } : { testIgnore: [COMMAND_TESTS, LIVE_TESTS] }),
  })),
);
const commandProject: Project = { name: "commands", testMatch: COMMAND_TESTS };

function localStoreServers() {
  const storeSettings = systemTestStoreSettings();
  return [
    {
      name: "store",
      command:
        process.env.PLAYWRIGHT_SKIP_BUILD === "1"
          ? `npx prisma migrate deploy && npm run start -- --port ${String(SYSTEM_TEST_PORT)}`
          : `npm run build && npm run start -- --port ${String(SYSTEM_TEST_PORT)}`,
      url: localStoreAddress,
      env: { ...storeSettings },
      reuseExistingServer: false,
      timeout: 300_000,
    },
    {
      name: "stripe-notices",
      command: `stripe listen --api-key "$STRIPE_SECRET_KEY" --events checkout.session.completed,checkout.session.expired,refund.updated,charge.refunded,refund.failed --forward-to ${localStoreAddress}/api/stripe/notices`,
      env: { STRIPE_SECRET_KEY: storeSettings.STRIPE_SECRET_KEY },
      wait: { stderr: /Ready!/ },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ];
}

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  forbidOnly: true,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: deployedStoreAddress ?? localStoreAddress,
    trace: "on-first-retry",
    actionTimeout: 15_000,
    navigationTimeout: 15_000,
  },
  projects: testsDeployedStore ? browserProjects : [...browserProjects, commandProject],
  ...(testsDeployedStore ? {} : { webServer: localStoreServers() }),
});
