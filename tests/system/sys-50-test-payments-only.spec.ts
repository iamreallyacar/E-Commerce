import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER, TITANIUM_MUG } from "../support/starting-data";
import { setUpStore } from "../support/store-setup";
import { addToCart, checkOutToStripe, logIn } from "../support/store-pages";
import { checkoutSessionOnPage, NOT_A_TEST_CARD, payOnStripePage } from "../support/stripe-payment-page";
import { systemTestStoreSettings } from "../support/system-settings";

// SYS-50's check is SYS-26's test-card checks and SYS-46's live key check. The live key check
// lives with SYS-46, and the test card paying is the first step of the SYS-29 test.

test.beforeEach(() => {
  setUpStore();
});

test.fail("SYS-50: a card that isn't a test card is refused, and Stripe records no payment", { annotation: { type: "expected to fail", description: "Milestone 1 slice 5 builds paying" } }, async ({ page }) => {
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await addToCart(page, TITANIUM_MUG.name);
  await checkOutToStripe(page);
  await payOnStripePage(page, NOT_A_TEST_CARD);

  await expect(page.getByText(/used a non test card/).first()).toBeVisible({ timeout: 30_000 });
  const session = await checkoutSessionOnPage(page, systemTestStoreSettings().STRIPE_SECRET_KEY);
  expect(session.payment_status).toBe("unpaid");
  expect(session.status).toBe("open");
});
