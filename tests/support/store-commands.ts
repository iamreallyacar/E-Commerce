import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export const PROJECT_ROOT = resolve(__dirname, "../..");
// Under the home folder rather than /tmp, so node_modules can be hard-linked: it must be on the
// same disk as the project.
const COPIES_FOLDER = join(homedir(), ".cache", "hcs-build-tests");

export interface CommandOutcome {
  exitCode: number | null;
  output: string;
  stoppedAtTimeLimit: boolean;
}

/**
 * A copy of the project's files in a new folder, so a build run by a test can never replace the
 * build the store under test is serving, and so .env, which git ignores, gives it no settings.
 * Next's build refuses a node_modules that is a link to outside the project, so node_modules is
 * hard-linked file by file instead.
 */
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
    cpSync(join(PROJECT_ROOT, path), join(copyRoot, path), { recursive: true });
  }
  execFileSync("cp", ["-al", join(PROJECT_ROOT, "node_modules"), join(copyRoot, "node_modules")]);
  return copyRoot;
}

/**
 * Runs an npm script with exactly the settings given plus what npm itself needs, and waits for it
 * to end. A script still running after the time limit is stopped, which the outcome records.
 */
export function runNpmScript(
  script: string,
  args: string[],
  settings: Partial<Record<string, string>>,
  options: { cwd: string; timeLimitMs: number },
): Promise<CommandOutcome> {
  // Next sets NODE_ENV to production for build and start anyway; it is given here because Next's
  // types make it a required part of every environment.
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
