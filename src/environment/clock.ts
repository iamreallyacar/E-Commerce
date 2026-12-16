import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";

let fixedTime: Date | null = null;

export function now(): Date {
  const clockFile = process.env.TEST_CLOCK_FILE;
  if (clockFile !== undefined && clockFile !== "" && existsSync(clockFile)) {
    const raw = readFileSync(clockFile, "utf8").trim();
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed);
    }
  }
  if (fixedTime !== null) {
    return new Date(fixedTime.getTime());
  }
  return new Date();
}

export function setTestClock(date: Date): void {
  fixedTime = new Date(date.getTime());
  const clockFile = process.env.TEST_CLOCK_FILE;
  if (clockFile !== undefined && clockFile !== "") {
    writeFileSync(clockFile, String(date.getTime()), "utf8");
  }
}

export function resetTestClock(): void {
  fixedTime = null;
  const clockFile = process.env.TEST_CLOCK_FILE;
  if (clockFile !== undefined && clockFile !== "" && existsSync(clockFile)) {
    rmSync(clockFile, { force: true });
  }
}
