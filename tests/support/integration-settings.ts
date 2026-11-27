import { existsSync } from "node:fs";
import { INTEGRATION_TEST_DATABASE_URL } from "./integration-database";

// The integration project's setup file: it runs before each test file imports the store's code, so
// Environment reads these settings. Locally the Stripe key comes from .env; in CI it is already set.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export const INTEGRATION_TEST_PUBLIC_ADDRESS = "http://localhost:3100";
// Integration tests sign their own Stripe notices with this, so it is never a real secret.
export const INTEGRATION_TEST_WEBHOOK_SECRET = "whsec_integration_tests_only";

process.env.DATABASE_URL = INTEGRATION_TEST_DATABASE_URL;
process.env.PUBLIC_ADDRESS = INTEGRATION_TEST_PUBLIC_ADDRESS;
process.env.STRIPE_WEBHOOK_SECRET = INTEGRATION_TEST_WEBHOOK_SECRET;
