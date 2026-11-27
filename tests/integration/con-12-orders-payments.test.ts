import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-12 Orders → Payments", () => {
  it.todo("opening a payment page for an order number, its lines, its total, an end 30 minutes away and return addresses returns the page's reference and a checkout.stripe.com address");
  it.todo("reading the state of a page just opened returns open");
  it.todo("verifying a notice body signed with the webhook signing secret returns which order was paid");
  it.todo("verifying a notice body with a wrong signature is refused as the notice isn't Stripe's");
});
