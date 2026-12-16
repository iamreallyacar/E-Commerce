import { expect, type Page } from "@playwright/test";
import { FUNATSU_ADDRESS } from "./starting-data";

export async function logIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText(/^Logged in as /)).toBeVisible();
}

export async function addToCart(page: Page, productName: string): Promise<void> {
  await page.goto("/");
  await page.getByRole("link", { name: productName }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
}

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
