// Next.js calls register once as a copy of the store starts. Without this check a copy with wrong
// settings would log the error and keep serving (SYS-46).
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { stopOnWrongSettings } = await import("./environment/settings");
    stopOnWrongSettings();
  }
}
