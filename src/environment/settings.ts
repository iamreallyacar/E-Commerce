// The store's settings and their checks (SYS-46, SYS-50, SYS-53).

export interface Settings {
  databaseUrl: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  /** The store's own address, without a trailing slash. */
  publicAddress: string;
}

export class SettingsError extends Error {
  readonly settingNames: string[];

  constructor(problems: SettingProblem[]) {
    super(`The store's settings are wrong:\n${problems.map((problem) => `- ${problem.message}`).join("\n")}`);
    this.name = "SettingsError";
    this.settingNames = problems.map((problem) => problem.settingName);
  }
}

const LIVE_MODE_KEY_PREFIXES = ["sk_live_", "rk_live_"];
// SYS-46 allows http:// only for exactly this host, for local runs and system tests.
const LOCAL_HOST = "localhost";

function databaseUrlProblem(value: string): string | undefined {
  return value.startsWith("postgresql://") || value.startsWith("postgres://")
    ? undefined
    : "DATABASE_URL must start with postgresql:// or postgres://";
}

function stripeSecretKeyProblem(value: string): string | undefined {
  if (LIVE_MODE_KEY_PREFIXES.some((prefix) => value.startsWith(prefix))) {
    return "STRIPE_SECRET_KEY is a live-mode key; the store takes test payments only (SYS-50)";
  }
  return value.startsWith("sk_test_") ? undefined : "STRIPE_SECRET_KEY must be a test-mode secret key, starting sk_test_";
}

function stripeWebhookSecretProblem(value: string): string | undefined {
  return value.startsWith("whsec_") ? undefined : "STRIPE_WEBHOOK_SECRET must start with whsec_";
}

function publicAddressProblem(value: string): string | undefined {
  const refusal = "PUBLIC_ADDRESS must be the store's https:// address, or http://localhost on a local copy";
  let address: URL;
  try {
    address = new URL(value);
  } catch {
    return refusal;
  }
  const allowedScheme = address.protocol === "https:" || (address.protocol === "http:" && address.hostname === LOCAL_HOST);
  const onlyAnOrigin =
    address.username === "" && address.password === "" && address.pathname === "/" && address.search === "" && address.hash === "";
  return allowedScheme && onlyAnOrigin ? undefined : refusal;
}

interface SettingProblem {
  settingName: string;
  message: string;
}

// Returns the value even when it is wrong, so every setting is checked before readSettings throws.
function checkSetting(
  source: Record<string, string | undefined>,
  settingName: string,
  problemWith: (value: string) => string | undefined,
  problems: SettingProblem[],
): string {
  const value = source[settingName];
  if (value === undefined || value === "") {
    problems.push({ settingName, message: `${settingName} is missing` });
    return "";
  }
  const message = problemWith(value);
  if (message !== undefined) {
    problems.push({ settingName, message });
  }
  return value;
}

/** Checks every setting before throwing, so one SettingsError names every wrong one. */
export function readSettings(source: Record<string, string | undefined> = process.env): Settings {
  const problems: SettingProblem[] = [];
  const checkedSettings: Settings = {
    databaseUrl: checkSetting(source, "DATABASE_URL", databaseUrlProblem, problems),
    stripeSecretKey: checkSetting(source, "STRIPE_SECRET_KEY", stripeSecretKeyProblem, problems),
    stripeWebhookSecret: checkSetting(source, "STRIPE_WEBHOOK_SECRET", stripeWebhookSecretProblem, problems),
    publicAddress: checkSetting(source, "PUBLIC_ADDRESS", publicAddressProblem, problems).replace(/\/$/, ""),
  };
  if (problems.length > 0) {
    throw new SettingsError(problems);
  }
  return checkedSettings;
}

let settingsFromEnvironment: Settings | undefined;

/** The settings from the environment, checked the first time they are asked for. */
export function settings(): Settings {
  settingsFromEnvironment ??= readSettings();
  return settingsFromEnvironment;
}

/** The check at build and at start: a copy with wrong settings names them and ends with exit code 1. */
export function stopOnWrongSettings(): void {
  try {
    readSettings();
  } catch (error) {
    if (error instanceof SettingsError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}
