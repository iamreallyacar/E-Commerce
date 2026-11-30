import { expect, type Page } from "@playwright/test";
import Stripe from "stripe";
import { DEMO_CUSTOMER } from "./starting-data";

export const STRIPE_TEST_CARD = "4242424242424242";
export const NOT_A_TEST_CARD = "4000123456789017";

/** Fills in Stripe's hosted payment page and presses its pay button. */
export async function payOnStripePage(page: Page, cardNumber: string): Promise<void> {
  await expect(page).toHaveURL(/^https:\/\/checkout\.stripe\.com\//);
  await page.locator("#email").fill(DEMO_CUSTOMER.email);
  await page.locator("#cardNumber").fill(cardNumber);
  await page.locator("#cardExpiry").fill("12 / 34");
  await page.locator("#cardCvc").fill("123");
  await page.locator("#billingName").fill("Kenji Mori");
  await page.getByTestId("hosted-payment-submit-button").click();
}

/** The Checkout Session behind the payment page the browser is on, read from Stripe itself. */
export async function checkoutSessionOnPage(page: Page, stripeSecretKey: string): Promise<Stripe.Checkout.Session> {
  const sessionId = /cs_test_[A-Za-z0-9]+/.exec(page.url())?.[0];
  if (sessionId === undefined) {
    throw new Error(`No Checkout Session id in the payment page's address: ${page.url()}`);
  }
  return new Stripe(stripeSecretKey).checkout.sessions.retrieve(sessionId);
}
