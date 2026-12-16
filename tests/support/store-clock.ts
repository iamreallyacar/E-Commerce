import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { SYSTEM_TEST_CLOCK_FILE } from "./system-settings";

export function setStoreTime(date: Date): void {
  writeFileSync(SYSTEM_TEST_CLOCK_FILE, String(date.getTime()), "utf8");
}

export function advanceStoreTime(ms: number): void {
  const current = existsSync(SYSTEM_TEST_CLOCK_FILE)
    ? Number(readFileSync(SYSTEM_TEST_CLOCK_FILE, "utf8").trim())
    : Date.now();
  const base = Number.isNaN(current) ? Date.now() : current;
  writeFileSync(SYSTEM_TEST_CLOCK_FILE, String(base + ms), "utf8");
}

export function resetStoreTime(): void {
  if (existsSync(SYSTEM_TEST_CLOCK_FILE)) {
    rmSync(SYSTEM_TEST_CLOCK_FILE, { force: true });
  }
}
