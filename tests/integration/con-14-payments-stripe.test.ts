import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-14 Payments → Stripe (real sandbox)", () => {
  it.todo("creating a Checkout Session in yen with one line, the order number, an expiry 30 minutes and 30 seconds away and return addresses returns its id and payment page address, in test mode");
  it.todo("reading that session returns state open, with the order number attached");
  it.todo("a Stripe error, such as reading a session id that doesn't exist, comes back as CON-12's refusal that Stripe can't be reached or refused");
});
