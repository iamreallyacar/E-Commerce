import { existsSync } from "node:fs";
import { INTEGRATION_TEST_DATABASE_URL } from "./integration-database";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export const INTEGRATION_TEST_PUBLIC_ADDRESS = "http://localhost:3100";
export const INTEGRATION_TEST_WEBHOOK_SECRET = "whsec_integration_tests_only";

process.env.DATABASE_URL = INTEGRATION_TEST_DATABASE_URL;
process.env.PUBLIC_ADDRESS = INTEGRATION_TEST_PUBLIC_ADDRESS;
process.env.STRIPE_WEBHOOK_SECRET = INTEGRATION_TEST_WEBHOOK_SECRET;
