import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export const PROJECT_ROOT = resolve(__dirname, "../..");
const COPIES_FOLDER = join(homedir(), ".cache", "hcs-build-tests");

export interface CommandOutcome {
  exitCode: number | null;
  output: string;
  stoppedAtTimeLimit: boolean;
}

export function copyOfProject(): string {
  mkdirSync(COPIES_FOLDER, { recursive: true });
  const copyRoot = mkdtempSync(join(COPIES_FOLDER, "copy-"));
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    cwd: PROJECT_ROOT,
    encoding: "utf8",
  })
    .split("\0")
    .filter((path) => path !== "");
  for (const path of files) {
    const srcPath = join(PROJECT_ROOT, path);
    if (!existsSync(srcPath)) {
      continue;
    }
    cpSync(srcPath, join(copyRoot, path), { recursive: true });
  }
  execFileSync("cp", ["-al", join(PROJECT_ROOT, "node_modules"), join(copyRoot, "node_modules")]);
  return copyRoot;
}

export function runNpmScript(
  script: string,
  args: string[],
  settings: Partial<Record<string, string>>,
  options: { cwd: string; timeLimitMs: number },
): Promise<CommandOutcome> {
  const neededByNpm = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", NODE_ENV: "production" as const };
  return new Promise((resolvePromise, reject) => {
    const child = spawn("npm", ["run", "--silent", script, "--", ...args], {
      cwd: options.cwd,
      env: { ...neededByNpm, ...settings },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
    let stoppedAtTimeLimit = false;
    const timer = setTimeout(() => {
      stoppedAtTimeLimit = true;
      child.kill("SIGTERM");
    }, options.timeLimitMs);
    child.on("error", reject);
    child.on("close", (exitCode: number | null) => {
      clearTimeout(timer);
      resolvePromise({ exitCode, output, stoppedAtTimeLimit });
    });
  });
}
