import { afterAll, describe, expect, it } from "vitest";
import { addToCart, customerCart } from "@/cart";
import { resetToStartingData } from "@/demo";
import { disconnectDatabase } from "@/environment";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";

describe("CON-20 Demo → Cart", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("loading the starting carts replaces every customer cart, so the demo customer's cart holds only its starting lines", async () => {
    await resetToStartingData();
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    await resetToStartingData();
    const cart = await customerCart(DEMO_CUSTOMER.id);
    expect(cart).toEqual({ lines: [], subtotal: 0, canCheckOut: false });
  });
});
