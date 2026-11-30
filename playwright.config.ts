import { defineConfig, devices, type Project } from "@playwright/test";
import { SYSTEM_TEST_PORT, systemTestStoreSettings } from "./tests/support/system-settings";

// SYS-48's two screen sizes.
const SCREEN_SIZES = {
  phone: { width: 360, height: 740 },
  laptop: { width: 1366, height: 768 },
} as const;

// SYS-51's browsers. WebKit and Edge need Ubuntu's libraries, so local runs default to the
// two that run anywhere, and CI names all four (see TESTING.md).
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

// Tests that run the store's commands rather than a browser, and tests that need the deployed store.
const COMMAND_TESTS = "**/*.command.spec.ts";
const LIVE_TESTS = "**/*.live.spec.ts";

// With E2E_BASE_URL set, the tests open that deployed store and run only the live tests. Without
// it, they build and start the store here with the system test settings, and Stripe's notices
// reach it through the Stripe CLI.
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
      command: `npm run build && npm run start -- --port ${String(SYSTEM_TEST_PORT)}`,
      url: localStoreAddress,
      env: { ...storeSettings },
      reuseExistingServer: false,
      timeout: 300_000,
    },
    {
      name: "stripe-notices",
      // The store acts only on the notice that a payment page was paid (SYS-27).
      command: `stripe listen --api-key "$STRIPE_SECRET_KEY" --events checkout.session.completed --forward-to ${localStoreAddress}/api/stripe/notices`,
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
  // System tests share the hcs_system database and setUpStore resets it between tests.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: deployedStoreAddress ?? localStoreAddress,
    trace: "on-first-retry",
    // Playwright counts a test that runs out of time as unexpected even when it is marked as
    // expected to fail, so a step that waits for a page not built yet must fail before the test's
    // own 30 seconds are up (EXPECTED FAILURES in TESTING.md).
    actionTimeout: 15_000,
    navigationTimeout: 15_000,
  },
  projects: testsDeployedStore ? browserProjects : [...browserProjects, commandProject],
  ...(testsDeployedStore ? {} : { webServer: localStoreServers() }),
});
