export interface Settings {
  databaseUrl: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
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

function weatherModeProblem(value: string): string | undefined {
  return value === "live" || value === "offline"
    ? undefined
    : "WEATHER_MODE must be 'live' or 'offline' when set";
}

export function readSettings(source: Record<string, string | undefined> = process.env): Settings {
  const problems: SettingProblem[] = [];
  const checkedSettings: Settings = {
    databaseUrl: checkSetting(source, "DATABASE_URL", databaseUrlProblem, problems),
    stripeSecretKey: checkSetting(source, "STRIPE_SECRET_KEY", stripeSecretKeyProblem, problems),
    stripeWebhookSecret: checkSetting(source, "STRIPE_WEBHOOK_SECRET", stripeWebhookSecretProblem, problems),
    publicAddress: checkSetting(source, "PUBLIC_ADDRESS", publicAddressProblem, problems).replace(/\/$/, ""),
  };
  const rawWeatherMode = source.WEATHER_MODE;
  if (rawWeatherMode !== undefined && rawWeatherMode !== "") {
    const weatherProblem = weatherModeProblem(rawWeatherMode);
    if (weatherProblem !== undefined) {
      problems.push({ settingName: "WEATHER_MODE", message: weatherProblem });
    }
  }
  if (problems.length > 0) {
    throw new SettingsError(problems);
  }
  return checkedSettings;
}

let settingsFromEnvironment: Settings | undefined;

export function settings(): Settings {
  settingsFromEnvironment ??= readSettings();
  return settingsFromEnvironment;
}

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
