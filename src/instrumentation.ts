const ORDER_EXPIRY_INTERVAL_MS = 60 * 1000;
const DEMO_RESET_INTERVAL_MS = 24 * 60 * 60 * 1000;

let timersStarted = false;

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { stopOnWrongSettings } = await import("./environment/settings");
    stopOnWrongSettings();

    if (
      !timersStarted &&
      process.env.NEXT_PHASE !== "phase-production-build" &&
      process.env.NODE_ENV !== "test"
    ) {
      timersStarted = true;
      const { expirePendingOrders } = await import("./orders");
      const { resetToStartingData } = await import("./demo");

      const expiryTimer = setInterval(() => {
        void expirePendingOrders().catch((error: unknown) => {
          console.error("Failed to expire pending orders:", error);
        });
      }, ORDER_EXPIRY_INTERVAL_MS);
      expiryTimer.unref();

      const resetTimer = setInterval(() => {
        void resetToStartingData().catch((error: unknown) => {
          console.error("Failed to run scheduled demo reset:", error);
        });
      }, DEMO_RESET_INTERVAL_MS);
      resetTimer.unref();
    }
  }
}
