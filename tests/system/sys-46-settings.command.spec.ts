import { rmSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { copyOfProject, runNpmScript } from "../support/store-commands";
import { systemTestStoreSettings } from "../support/system-settings";

// A key shaped like Stripe's live-mode secret keys; it is never sent to Stripe.
const LIVE_MODE_KEY = "sk_live_" + "0".repeat(24);
const BUILD_TIME_LIMIT_MS = 240_000;
const START_TIME_LIMIT_MS = 30_000;
const UNUSED_PORT = "3199";

function settingsWithStripeKey(stripeKey: string | undefined): Partial<Record<string, string>> {
  const rightSettings = systemTestStoreSettings();
  return {
    DATABASE_URL: rightSettings.DATABASE_URL,
    STRIPE_WEBHOOK_SECRET: rightSettings.STRIPE_WEBHOOK_SECRET,
    PUBLIC_ADDRESS: rightSettings.PUBLIC_ADDRESS,
    ...(stripeKey === undefined ? {} : { STRIPE_SECRET_KEY: stripeKey }),
  };
}

test.describe("SYS-46 the build refuses wrong settings", () => {
  test.setTimeout(BUILD_TIME_LIMIT_MS + 60_000);

  for (const [description, stripeKey] of [
    ["a live-mode Stripe key", LIVE_MODE_KEY],
    ["no Stripe key", undefined],
  ] as const) {
    test(`SYS-46: the build stops with ${description} and names the setting`, async () => {
      const projectCopy = copyOfProject();
      const outcome = await runNpmScript("build", [], settingsWithStripeKey(stripeKey), {
        cwd: projectCopy,
        timeLimitMs: BUILD_TIME_LIMIT_MS,
      });
      rmSync(projectCopy, { recursive: true });
      expect(outcome.exitCode, outcome.output).not.toBe(0);
      expect(outcome.output).toContain("STRIPE_SECRET_KEY");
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

  for (const [description, stripeKey] of [
    ["a live-mode Stripe key", LIVE_MODE_KEY],
    ["no Stripe key", undefined],
  ] as const) {
    test(`SYS-46: a copy started with ${description} stops and names the setting`, async () => {
      test.setTimeout(START_TIME_LIMIT_MS + 30_000);
      const outcome = await runNpmScript("start", ["--port", UNUSED_PORT], settingsWithStripeKey(stripeKey), {
        cwd: builtCopy,
        timeLimitMs: START_TIME_LIMIT_MS,
      });
      expect(outcome.stoppedAtTimeLimit, `still running after ${String(START_TIME_LIMIT_MS)} ms:\n${outcome.output}`).toBe(false);
      expect(outcome.exitCode).not.toBe(0);
      expect(outcome.output).toContain("STRIPE_SECRET_KEY");
    });
  }
});
