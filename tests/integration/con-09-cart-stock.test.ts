import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-9 Cart → Stock", () => {
  it.todo("asking for the starting product for the demo customer returns its available count");
  it.todo("asking inside a transaction with locking makes a second transaction asking with locking for the same product wait until the first ends");
});
