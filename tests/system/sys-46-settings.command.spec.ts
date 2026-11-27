import { rmSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { copyOfProject, runNpmScript } from "../support/store-commands";
import { systemTestStoreSettings } from "../support/system-settings";

// A key shaped like Stripe's live-mode secret keys; it is never sent to Stripe.
const LIVE_MODE_KEY = "sk_live_" + "0".repeat(24);
const BUILD_TIME_LIMIT_MS = 240_000;
const START_TIME_LIMIT_MS = 30_000;
const UNUSED_PORT = "3199";
// SYS-53 allows http:// only on localhost.
const NOT_HTTPS_ADDRESS = "http://store.example";

// Each wrong setting, with undefined for one left out, and the setting the message must name.
const WRONG_SETTINGS = [
  { description: "a live-mode Stripe key", changes: { STRIPE_SECRET_KEY: LIVE_MODE_KEY }, namedSetting: "STRIPE_SECRET_KEY" },
  { description: "no Stripe key", changes: { STRIPE_SECRET_KEY: undefined }, namedSetting: "STRIPE_SECRET_KEY" },
  { description: "a store address that isn't https://", changes: { PUBLIC_ADDRESS: NOT_HTTPS_ADDRESS }, namedSetting: "PUBLIC_ADDRESS" },
] as const;

function settingsWith(changes: Partial<Record<string, string | undefined>>): Partial<Record<string, string>> {
  const rightSettings = systemTestStoreSettings();
  const mergedSettings: Record<string, string | undefined> = {
    DATABASE_URL: rightSettings.DATABASE_URL,
    STRIPE_SECRET_KEY: rightSettings.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: rightSettings.STRIPE_WEBHOOK_SECRET,
    PUBLIC_ADDRESS: rightSettings.PUBLIC_ADDRESS,
    ...changes,
  };
  return Object.fromEntries(
    Object.entries(mergedSettings).filter((setting): setting is [string, string] => setting[1] !== undefined),
  );
}

test.describe("SYS-46 the build refuses wrong settings", () => {
  test.setTimeout(BUILD_TIME_LIMIT_MS + 60_000);

  for (const { description, changes, namedSetting } of WRONG_SETTINGS) {
    test.fail(`SYS-46: the build stops with ${description} and names the setting`, { annotation: { type: "expected to fail", description: "Milestone 1 slice 1 builds the settings checks" } }, async () => {
      const projectCopy = copyOfProject();
      const outcome = await runNpmScript("build", [], settingsWith(changes), {
        cwd: projectCopy,
        timeLimitMs: BUILD_TIME_LIMIT_MS,
      });
      rmSync(projectCopy, { recursive: true });
      expect(outcome.exitCode, outcome.output).not.toBe(0);
      expect(outcome.output).toContain(namedSetting);
    });
  }
});

test.describe("SYS-46 a starting copy refuses wrong settings", () => {
  let builtCopy = "";

  test.beforeAll(async () => {
    test.setTimeout(BUILD_TIME_LIMIT_MS + 60_000);
    builtCopy = copyOfProject();
    const build = await runNpmScript("build", [], { ...systemTestStoreSettings() }, {
      cwd: builtCopy,
      timeLimitMs: BUILD_TIME_LIMIT_MS,
    });
    if (build.exitCode !== 0) {
      throw new Error(`The build with the right settings failed:\n${build.output}`);
    }
  });

  test.afterAll(() => {
    rmSync(builtCopy, { recursive: true });
  });

  for (const { description, changes, namedSetting } of WRONG_SETTINGS) {
    test.fail(`SYS-46: a copy started with ${description} stops and names the setting`, { annotation: { type: "expected to fail", description: "Milestone 1 slice 1 builds the settings checks" } }, async () => {
      test.setTimeout(START_TIME_LIMIT_MS + 30_000);
      const outcome = await runNpmScript("start", ["--port", UNUSED_PORT], settingsWith(changes), {
        cwd: builtCopy,
        timeLimitMs: START_TIME_LIMIT_MS,
      });
      expect(outcome.stoppedAtTimeLimit, `still running after ${String(START_TIME_LIMIT_MS)} ms:\n${outcome.output}`).toBe(false);
      expect(outcome.exitCode).not.toBe(0);
      expect(outcome.output).toContain(namedSetting);
    });
  }
});
