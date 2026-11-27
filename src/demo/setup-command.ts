// The owner's setup command, npm run setup, which runs the migrations first (MODULES/demo.md).
import { disconnectDatabase } from "@/environment";
import { resetToStartingData } from "./reset";

async function setUpStore(): Promise<void> {
  try {
    await resetToStartingData();
    console.log("The store is set up.");
  } finally {
    await disconnectDatabase();
  }
}

setUpStore().catch((error: unknown) => {
  // The owner runs this by hand, so the whole error, with its message, is what they need to see.
  console.error(error);
  process.exitCode = 1;
});
