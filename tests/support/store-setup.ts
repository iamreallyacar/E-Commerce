import { execFileSync } from "node:child_process";
import { systemTestStoreSettings } from "./system-settings";

export function setUpStore(): void {
  execFileSync("npm", ["run", "--silent", "setup"], {
    env: { ...process.env, ...systemTestStoreSettings() },
    stdio: "pipe",
    encoding: "utf8",
  });
}
