import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-22 Any component → Environment", () => {
  it.todo("asking for DATABASE_URL returns its checked value");
  it.todo("asking for a new transaction returns one whose writes are undone when it fails");
  it.todo("asking for the time returns the current time");
});
