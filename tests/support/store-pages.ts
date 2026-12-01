import { expect, type Page } from "@playwright/test";
import { FUNATSU_ADDRESS } from "./starting-data";

// The labels and buttons of the store's pages that system tests use, in one place, so a renamed
// control is changed here only.

export async function logIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await submitLogin(page, email, password);
  // Waiting for the header keeps the next page load from cancelling the login action.
  await expect(page.getByText(/^Logged in as /)).toBeVisible();
}

export async function submitLogin(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

export async function register(page: Page, name: string, email: string, password: string): Promise<void> {
  await page.goto("/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText(`Logged in as ${name}`)).toBeVisible();
}

export async function logOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
}

export function uniqueTestIp(): string {
  const octet = (): number => Math.floor(Math.random() * 254) + 1;
  return `10.${String(octet())}.${String(octet())}.${String(octet())}`;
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
