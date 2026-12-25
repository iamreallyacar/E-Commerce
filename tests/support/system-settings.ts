import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export const SYSTEM_TEST_PORT = Number(process.env.SYSTEM_TEST_PORT ?? "3100");
export const SYSTEM_TEST_CLOCK_FILE = process.env.SYSTEM_TEST_CLOCK_FILE ?? join(tmpdir(), "hcs-system-test-clock.txt");
const DEFAULT_SYSTEM_TEST_DATABASE_URL = "postgresql://hcs:hcs-local-only@127.0.0.1:54329/hcs_system";

function requireEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`System tests need ${name} in the environment or in .env (see TESTING.md)`);
  }
  return value;
}

function stripeNoticeSigningSecret(stripeSecretKey: string): string {
  const cached = process.env.SYSTEM_TEST_STRIPE_WEBHOOK_SECRET;
  if (cached !== undefined) {
    return cached;
  }
  const secret = execFileSync("stripe", ["listen", "--api-key", stripeSecretKey, "--print-secret"], {
    encoding: "utf8",
  }).trim();
  if (!secret.startsWith("whsec_")) {
    throw new Error("The Stripe CLI did not print a webhook signing secret");
  }
  process.env.SYSTEM_TEST_STRIPE_WEBHOOK_SECRET = secret;
  return secret;
}

export interface StoreSettings {
  DATABASE_URL: string;
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  PUBLIC_ADDRESS: string;
  TEST_CLOCK_FILE: string;
  WEATHER_MODE: string;
}

export function systemTestStoreSettings(): StoreSettings {
  const stripeSecretKey = requireEnvironmentValue("STRIPE_SECRET_KEY");
  return {
    DATABASE_URL: process.env.SYSTEM_TEST_DATABASE_URL ?? DEFAULT_SYSTEM_TEST_DATABASE_URL,
    STRIPE_SECRET_KEY: stripeSecretKey,
    STRIPE_WEBHOOK_SECRET: stripeNoticeSigningSecret(stripeSecretKey),
    PUBLIC_ADDRESS: `http://localhost:${String(SYSTEM_TEST_PORT)}`,
    TEST_CLOCK_FILE: SYSTEM_TEST_CLOCK_FILE,
    WEATHER_MODE: "offline",
  };
}
