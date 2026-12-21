import Stripe from "stripe";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addToCart, customerCart } from "@/cart";
import { resetToStartingData } from "@/demo";
import { database, disconnectDatabase } from "@/environment";
import { acceptPaymentNotice, orderForCustomer, startPaying } from "@/orders";
import { variantNumbers as productNumbers } from "@/stock";
import { INTEGRATION_TEST_PUBLIC_ADDRESS, INTEGRATION_TEST_WEBHOOK_SECRET } from "../support/integration-settings";
import { DEMO_CUSTOMER, FUNATSU_ADDRESS, TITANIUM_MUG } from "../support/starting-data";

function signedPaidNotice(orderNumber: string, reference: string): { body: string; signature: string } {
  const body = JSON.stringify({
    id: `evt_${orderNumber}`,
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: reference,
        object: "checkout.session",
        payment_status: "paid",
        client_reference_id: orderNumber,
      },
    },
  });
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload: body,
    secret: INTEGRATION_TEST_WEBHOOK_SECRET,
  });
  return { body, signature };
}

const SHIPPING_ADDRESS = {
  postcode: FUNATSU_ADDRESS.postcode,
  prefecture: FUNATSU_ADDRESS.prefecture,
  city: FUNATSU_ADDRESS.city,
  street: FUNATSU_ADDRESS.street,
  building: null,
};

describe("CON-6 Pages → Orders", () => {
  beforeEach(async () => {
    await resetToStartingData();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("starting to pay for the demo customer's cart with a shipping address and return addresses returns the address of a Stripe test-mode payment page, and creates a pending order", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);

    const outcome = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    expect(outcome.orderNumber).toMatch(/^HCS-[2-9A-HJ-NP-Z]{6}$/);
    expect(outcome.paymentPageAddress).toMatch(/^https:\/\/checkout\.stripe\.com\//);

    const shown = await orderForCustomer(DEMO_CUSTOMER.id, outcome.orderNumber, null);
    expect(shown.ok).toBe(true);
    if (shown.ok) {
      expect(shown.order.status).toBe("pending");
      expect(shown.order.statusMessage).toBe("This order hasn't been paid yet.");
      expect(shown.order.total).toBe(TITANIUM_MUG.priceYen);
    }
  });

  it("starting to pay with an empty cart is refused as the cart can't be bought as it is", async () => {
    const outcome = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });

    expect(outcome).toEqual({
      ok: false,
      refusal: "cart-cannot-be-bought",
      cart: { lines: [], subtotal: 0, canCheckOut: false },
    });
  });

  it("a verified checkout.session.completed notice for that order marks it paid, and showing the order to the customer returns status Paid", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 2);
    const paidStart = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });
    if (!paidStart.ok) {
      throw new Error("Expected startPaying to succeed");
    }

    const notice = signedPaidNotice(paidStart.orderNumber, "cs_test_paid_1");
    expect(await acceptPaymentNotice(notice.body, notice.signature)).toEqual({ ok: true });

    const shown = await orderForCustomer(DEMO_CUSTOMER.id, paidStart.orderNumber, null);
    expect(shown.ok).toBe(true);
    if (shown.ok) {
      expect(shown.order.status).toBe("paid");
      expect(shown.order.statusMessage).toBe("Paid");
    }
    const numbers = await productNumbers(database(), [TITANIUM_MUG.id], null);
    expect(numbers.get(TITANIUM_MUG.id)).toEqual({
      stock: TITANIUM_MUG.stock - 2,
      held: 0,
      available: TITANIUM_MUG.stock - 2,
    });
    expect((await customerCart(DEMO_CUSTOMER.id)).lines).toEqual([]);
  });

  it("the same notice passed on a second time changes nothing", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 2);
    const paidStart = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });
    if (!paidStart.ok) {
      throw new Error("Expected startPaying to succeed");
    }

    const notice = signedPaidNotice(paidStart.orderNumber, "cs_test_paid_2");
    expect(await acceptPaymentNotice(notice.body, notice.signature)).toEqual({ ok: true });
    expect(await acceptPaymentNotice(notice.body, notice.signature)).toEqual({ ok: true });

    const numbers = await productNumbers(database(), [TITANIUM_MUG.id], null);
    expect(numbers.get(TITANIUM_MUG.id)?.stock).toBe(TITANIUM_MUG.stock - 2);
  });

  it("a notice with a wrong signature is refused as the notice isn't Stripe's, and the order stays pending", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const paidStart = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });
    if (!paidStart.ok) {
      throw new Error("Expected startPaying to succeed");
    }

    const notice = signedPaidNotice(paidStart.orderNumber, "cs_test_forged");
    expect(await acceptPaymentNotice(notice.body, "t=1,v1=forged")).toEqual({
      ok: false,
      refusal: "not-stripe",
    });

    const shown = await orderForCustomer(DEMO_CUSTOMER.id, paidStart.orderNumber, null);
    expect(shown.ok).toBe(true);
    if (shown.ok) {
      expect(shown.order.status).toBe("pending");
    }
  });

  it("showing an order that doesn't exist, or another customer's order, is refused as order not found", async () => {
    await addToCart(DEMO_CUSTOMER.id, TITANIUM_MUG.id, 1);
    const paidStart = await startPaying({
      customerId: DEMO_CUSTOMER.id,
      shippingAddress: SHIPPING_ADDRESS,
      successAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}`,
      leaveAddress: `${INTEGRATION_TEST_PUBLIC_ADDRESS}/cart`,
    });
    if (!paidStart.ok) {
      throw new Error("Expected startPaying to succeed");
    }

    expect(await orderForCustomer(DEMO_CUSTOMER.id, "HCS-222222", null)).toEqual({
      ok: false,
      refusal: "order-not-found",
    });
    expect(await orderForCustomer("acct-other-customer", paidStart.orderNumber, null)).toEqual({
      ok: false,
      refusal: "order-not-found",
    });
  });
});
