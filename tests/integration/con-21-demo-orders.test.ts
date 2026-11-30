import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addToCart } from "@/cart";
import { resetToStartingData } from "@/demo";
import { disconnectDatabase } from "@/environment";
import { orderForCustomer, startPaying } from "@/orders";
import { INTEGRATION_TEST_PUBLIC_ADDRESS } from "../support/integration-settings";
import { DEMO_CUSTOMER, FUNATSU_ADDRESS } from "../support/starting-data";

describe("CON-21 Demo → Orders", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("loading the starting orders replaces all orders, so an order made before is gone and only the starting orders are left", async () => {
    await addToCart(DEMO_CUSTOMER.id, "prod-titanium-mug", 1);
    const started = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: {
        postcode: FUNATSU_ADDRESS.postcode,
        prefecture: FUNATSU_ADDRESS.prefecture,
        city: FUNATSU_ADDRESS.city,
        street: FUNATSU_ADDRESS.street,
        building: null,
      },
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });
    if (!started.ok) {
      throw new Error("Expected startPaying to succeed");
    }

    await resetToStartingData();

    expect(await orderForCustomer(DEMO_CUSTOMER.id, started.orderNumber, null)).toEqual({
      ok: false,
      refusal: "order-not-found",
    });
  });
});
