import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";
import { setUpStore } from "../support/store-setup";
import { addToCart, checkOutToStripe, logIn } from "../support/store-pages";
import { checkoutSessionOnPage, NOT_A_TEST_CARD, payOnStripePage } from "../support/stripe-payment-page";
import { systemTestStoreSettings } from "../support/system-settings";

test.beforeEach(() => {
  setUpStore();
});

test("SYS-50: a card that isn't a test card is refused, and Stripe records no payment", async ({ page }) => {
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await addToCart(page, TITANIUM_MUG.name);
  await checkOutToStripe(page);
  await payOnStripePage(page, NOT_A_TEST_CARD);

  await expect(page.getByText(/used a non test card/).first()).toBeVisible({ timeout: 30_000 });
  const session = await checkoutSessionOnPage(page, systemTestStoreSettings().STRIPE_SECRET_KEY);
  expect(session.payment_status).toBe("unpaid");
  expect(session.status).toBe("open");
});
