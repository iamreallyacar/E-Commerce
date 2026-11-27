import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-4 Pages → Catalogue", () => {
  it.todo("after setup, the product list for a visitor returns the one starting product with its name, price, picture address and available count");
  it.todo("asking for the starting product by its id returns it");
  it.todo("asking for a product id that doesn't exist is refused as product not found");
  it.todo("a product taken off sale is left out of the product list, and asking for it is refused as product off sale");
});
