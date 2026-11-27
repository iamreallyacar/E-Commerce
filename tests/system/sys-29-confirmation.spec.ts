import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER, FUNATSU_ADDRESS, TITANIUM_MUG } from "../support/starting-data";
import { setUpStore } from "../support/store-setup";
import { addToCart, checkOutToStripe, logIn } from "../support/store-pages";
import { payOnStripePage, STRIPE_TEST_CARD } from "../support/stripe-payment-page";

const ORDER_NUMBER = /HCS-[2-9A-HJ-NP-Z]{6}/;
// Through the Stripe CLI, notices arrived 0.4 to 1.4 seconds after payment (Spikes in ARCHITECTURE.md).
const NOTICE_WAIT_MS = 15_000;

test.beforeEach(() => {
  setUpStore();
});

test.fail("SYS-29: paying with the test card shows the order number, lines, total, address and Paid", { annotation: { type: "expected to fail", description: "Milestone 1 slice 5 builds paying and the confirmation" } }, async ({ page }) => {
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await addToCart(page, TITANIUM_MUG.name);
  await checkOutToStripe(page);
  await payOnStripePage(page, STRIPE_TEST_CARD);

  await expect(page).toHaveURL(/^http:\/\/localhost:\d+\//, { timeout: 30_000 });
  const confirmation = page.getByRole("main");
  await expect(confirmation.getByRole("heading", { name: ORDER_NUMBER })).toBeVisible();
  await expect(confirmation.getByRole("row", { name: new RegExp(`${TITANIUM_MUG.name}.*1.*${TITANIUM_MUG.price}`) })).toBeVisible();
  await expect(confirmation.getByText(`Total ${TITANIUM_MUG.price}`)).toBeVisible();
  await expect(confirmation.getByText(FUNATSU_ADDRESS.shown)).toBeVisible();
  // The notice can land just after the browser returns, so the page is reloaded until it does.
  await expect(async () => {
    await page.reload();
    await expect(confirmation.getByText("Paid", { exact: true })).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: NOTICE_WAIT_MS });
});
