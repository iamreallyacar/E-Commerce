import { defineConfig, devices, type Project } from "@playwright/test";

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

const selectedBrowsers = browsersFromSetting(process.env.E2E_BROWSERS ?? "chromium,firefox");

const projects: Project[] = selectedBrowsers.flatMap((browser) =>
  Object.entries(SCREEN_SIZES).map(([sizeName, viewport]) => ({
    name: `${browser}-${sizeName}`,
    use: { ...BROWSERS[browser], viewport },
  })),
);

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "on-first-retry" },
  projects,
});
