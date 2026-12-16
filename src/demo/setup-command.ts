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
  console.error(error);
  process.exitCode = 1;
});
