import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-6 Pages → Orders", () => {
  it.todo("starting to pay for the demo customer's cart with a shipping address and return addresses returns the address of a Stripe test-mode payment page, and creates a pending order");
  it.todo("starting to pay with an empty cart is refused as the cart can't be bought as it is");
  it.todo("a verified checkout.session.completed notice for that order marks it paid, and showing the order to the customer returns status Paid");
  it.todo("the same notice passed on a second time changes nothing");
  it.todo("a notice with a wrong signature is refused as the notice isn't Stripe's, and the order stays pending");
  it.todo("showing an order that doesn't exist, or another customer's order, is refused as order not found");
});
