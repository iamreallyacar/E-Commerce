import { describe, expect, it } from "vitest";
import { statusMessage } from "./status-messages";

describe("status messages", () => {
  it("Paid and cancelled orders show their messages whatever the session id", () => {
    expect(statusMessage("paid", false, null)).toBe("Paid");
    expect(statusMessage("paid", true, "open")).toBe("Paid");
    expect(statusMessage("cancelled", false, null)).toBe("This order was cancelled because it wasn't paid in time.");
    expect(statusMessage("cancelled", true, "complete")).toBe("This order was cancelled because it wasn't paid in time.");
    expect(statusMessage("shipped", false, null)).toBe("Shipped");
    expect(statusMessage("delivered", false, null)).toBe("Delivered");
  });

  it('A pending order shows "Your payment is being confirmed." only with a matching session id and a complete page, or a matching id and Stripe unreachable', () => {
    expect(statusMessage("pending", true, "complete")).toBe("Your payment is being confirmed.");
    expect(statusMessage("pending", true, "stripe-unavailable")).toBe("Your payment is being confirmed.");
  });

  it('A pending order with no session id, a different one, or an open page shows "This order hasn\'t been paid yet."', () => {
    expect(statusMessage("pending", false, null)).toBe("This order hasn't been paid yet.");
    expect(statusMessage("pending", false, "complete")).toBe("This order hasn't been paid yet.");
    expect(statusMessage("pending", false, "stripe-unavailable")).toBe("This order hasn't been paid yet.");
    expect(statusMessage("pending", true, "open")).toBe("This order hasn't been paid yet.");
    expect(statusMessage("pending", true, "expired")).toBe("This order hasn't been paid yet.");
    expect(statusMessage("pending", true, null)).toBe("This order hasn't been paid yet.");
  });
});
