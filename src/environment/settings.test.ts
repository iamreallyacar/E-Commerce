import { describe, expect, it } from "vitest";
import { readSettings, SettingsError } from "./settings";

const RIGHT_SOURCE = {
  DATABASE_URL: "postgresql://hcs:secret@127.0.0.1:54329/hcs_dev",
  STRIPE_SECRET_KEY: "sk_test_abc123",
  STRIPE_WEBHOOK_SECRET: "whsec_abc123",
  PUBLIC_ADDRESS: "https://store.example",
} as const;

function settingsErrorFor(source: Record<string, string | undefined>): SettingsError {
  try {
    readSettings(source);
  } catch (error) {
    if (error instanceof SettingsError) {
      return error;
    }
    throw error;
  }
  throw new Error("readSettings accepted settings it should have refused");
}

describe("settings", () => {
  it("returns right settings as Settings, accepting both postgresql:// and postgres://", () => {
    expect(readSettings(RIGHT_SOURCE)).toEqual({
      databaseUrl: RIGHT_SOURCE.DATABASE_URL,
      stripeSecretKey: RIGHT_SOURCE.STRIPE_SECRET_KEY,
      stripeWebhookSecret: RIGHT_SOURCE.STRIPE_WEBHOOK_SECRET,
      publicAddress: RIGHT_SOURCE.PUBLIC_ADDRESS,
    });
    const shortScheme = "postgres://hcs:secret@127.0.0.1:54329/hcs_dev";
    expect(readSettings({ ...RIGHT_SOURCE, DATABASE_URL: shortScheme }).databaseUrl).toBe(shortScheme);
  });

  it("throws a SettingsError naming a missing STRIPE_SECRET_KEY, and an empty one", () => {
    for (const missingKey of [undefined, ""]) {
      const error = settingsErrorFor({ ...RIGHT_SOURCE, STRIPE_SECRET_KEY: missingKey });
      expect(error.settingNames).toEqual(["STRIPE_SECRET_KEY"]);
      expect(error.message).toContain("STRIPE_SECRET_KEY is missing");
    }
  });

  it("throws a SettingsError for an sk_live_ and an rk_live_ key, saying it is live-mode", () => {
    for (const liveKey of ["sk_live_abc123", "rk_live_abc123"]) {
      const error = settingsErrorFor({ ...RIGHT_SOURCE, STRIPE_SECRET_KEY: liveKey });
      expect(error.settingNames).toEqual(["STRIPE_SECRET_KEY"]);
      expect(error.message).toContain("STRIPE_SECRET_KEY is a live-mode key");
    }
  });

  it("names a missing STRIPE_WEBHOOK_SECRET and a wrong DATABASE_URL in one SettingsError", () => {
    const error = settingsErrorFor({ ...RIGHT_SOURCE, STRIPE_WEBHOOK_SECRET: undefined, DATABASE_URL: "mysql://db" });
    expect([...error.settingNames].sort()).toEqual(["DATABASE_URL", "STRIPE_WEBHOOK_SECRET"]);
    expect(error.message).toContain("DATABASE_URL must start with postgresql:// or postgres://");
    expect(error.message).toContain("STRIPE_WEBHOOK_SECRET is missing");
  });

  it("accepts PUBLIC_ADDRESS only as https:// or http://localhost, and drops a trailing slash", () => {
    for (const accepted of ["https://store.example", "http://localhost", "http://localhost:3100"]) {
      expect(readSettings({ ...RIGHT_SOURCE, PUBLIC_ADDRESS: accepted }).publicAddress).toBe(accepted);
    }
    expect(readSettings({ ...RIGHT_SOURCE, PUBLIC_ADDRESS: "https://store.example/" }).publicAddress).toBe("https://store.example");
    const refused = [
      "http://store.example",
      "http://localhost.evil.example",
      "http://localhost@evil.example",
      "http://127.0.0.1",
      "https://store.example/shop",
      undefined,
    ];
    for (const address of refused) {
      expect(settingsErrorFor({ ...RIGHT_SOURCE, PUBLIC_ADDRESS: address }).settingNames, String(address)).toEqual(["PUBLIC_ADDRESS"]);
    }
  });
});
