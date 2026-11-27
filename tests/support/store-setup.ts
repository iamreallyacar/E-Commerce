import { execFileSync } from "node:child_process";
import { systemTestStoreSettings } from "./system-settings";

/** Puts the store under test back to its starting data with the owner's setup command (SYS-46). */
export function setUpStore(): void {
  execFileSync("npm", ["run", "--silent", "setup"], {
    env: { ...process.env, ...systemTestStoreSettings() },
    stdio: "pipe",
    encoding: "utf8",
  });
}
