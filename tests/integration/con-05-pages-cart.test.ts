import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-5 Pages → Cart", () => {
  it.todo("adding 1 of the starting product to the demo customer's empty cart returns one line with its name, current price, quantity 1, line total, the subtotal, and checkout can start");
  it.todo("adding the same product again combines it onto the one line");
  it.todo("showing the demo customer's cart after that returns the same line");
  it.todo("adding more than the available count is refused as only N available, with N the available count");
  it.todo("adding a product that doesn't exist or is off sale is refused as no longer available");
});
