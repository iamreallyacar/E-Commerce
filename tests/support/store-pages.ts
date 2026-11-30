import { expect, type Page } from "@playwright/test";
import { FUNATSU_ADDRESS } from "./starting-data";

// The labels and buttons of the store's pages that system tests use, in one place, so a renamed
// control is changed here only.

export async function logIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  // Waiting for the header keeps the next page load from cancelling the login action.
  await expect(page.getByText(/^Logged in as /)).toBeVisible();
}

export async function addToCart(page: Page, productName: string): Promise<void> {
  await page.goto("/");
  await page.getByRole("link", { name: productName }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  // Adding opens the cart; waiting for it keeps the next page load from cancelling the add.
  await expect(page).toHaveURL(/\/cart$/);
}

/** From the cart, through the address and review steps, to Stripe's payment page. */
export async function checkOutToStripe(page: Page): Promise<void> {
  await page.goto("/cart");
  await page.getByRole("button", { name: "Check out" }).click();
  await page.getByLabel("Postcode").fill(FUNATSU_ADDRESS.postcode);
  await page.getByLabel("Prefecture").selectOption(FUNATSU_ADDRESS.prefecture);
  await page.getByLabel("City").fill(FUNATSU_ADDRESS.city);
  await page.getByLabel("Street address").fill(FUNATSU_ADDRESS.street);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Pay" }).click();
  await expect(page).toHaveURL(/^https:\/\/checkout\.stripe\.com\//);
}
