const ORDER_EXPIRY_INTERVAL_MS = 60 * 1000;
const OUTBOX_DRAIN_INTERVAL_MS = 5 * 1000;
const DEMO_RESET_INTERVAL_MS = 24 * 60 * 60 * 1000;

let timersStarted = false;
let expiryRunning = false;
let outboxRunning = false;
let resetRunning = false;

export async function runGuardedTask(
  isRunning: () => boolean,
  setRunning: (value: boolean) => void,
  label: string,
  task: () => Promise<unknown>,
): Promise<boolean> {
  if (isRunning()) {
    return false;
  }
  setRunning(true);
  try {
    await task();
    return true;
  } catch (error: unknown) {
    console.error(`Failed to ${label}:`, error);
    return false;
  } finally {
    setRunning(false);
  }
}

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
      const { drainOutbox } = await import("./email");
      const { resetToStartingData } = await import("./demo");

      const expiryTimer = setInterval(() => {
        void runGuardedTask(
          () => expiryRunning,
          (value) => {
            expiryRunning = value;
          },
          "expire pending orders",
          () => expirePendingOrders(),
        );
      }, ORDER_EXPIRY_INTERVAL_MS);
      expiryTimer.unref();

      const outboxTimer = setInterval(() => {
        void runGuardedTask(
          () => outboxRunning,
          (value) => {
            outboxRunning = value;
          },
          "drain email outbox",
          () => drainOutbox(),
        );
      }, OUTBOX_DRAIN_INTERVAL_MS);
      outboxTimer.unref();

      const resetTimer = setInterval(() => {
        void runGuardedTask(
          () => resetRunning,
          (value) => {
            resetRunning = value;
          },
          "run scheduled demo reset",
          () => resetToStartingData(),
        );
      }, DEMO_RESET_INTERVAL_MS);
      resetTimer.unref();
    }
  }
}
