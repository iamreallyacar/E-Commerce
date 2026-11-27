import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-11 Orders → Stock", () => {
  it.todo("holding 1 unit for an order inside a transaction raises the held units by 1 and leaves the stock unchanged");
  it.todo("selling an order's held units lowers the stock and the held units by 1");
  it.todo("holding more units than are available is refused as not enough available");
});
