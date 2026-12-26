import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";

let fixedTime: Date | null = null;

export function now(): Date {
  const clockFile = process.env.TEST_CLOCK_FILE;
  if (clockFile !== undefined && clockFile !== "") {
    try {
      if (existsSync(clockFile)) {
        const raw = readFileSync(clockFile, "utf8").trim();
        if (/^\d+$/.test(raw)) {
          const parsed = Number.parseInt(raw, 10);
          if (Number.isSafeInteger(parsed)) {
            return new Date(parsed);
          }
        }
      }
    } catch {
      void 0;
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
    const tmpFile = `${clockFile}.tmp`;
    writeFileSync(tmpFile, String(date.getTime()), "utf8");
    renameSync(tmpFile, clockFile);
  }
}

export function resetTestClock(): void {
  fixedTime = null;
  const clockFile = process.env.TEST_CLOCK_FILE;
  if (clockFile !== undefined && clockFile !== "") {
    try {
      rmSync(clockFile, { force: true });
    } catch {
      void 0;
    }
  }
}
