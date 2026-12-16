import { expect, test } from "@playwright/test";
import { DEMO_CUSTOMER } from "../support/starting-data";
import { logIn, logOut } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

// Milestone 6 adds the order history replay check once /orders exists.
test.fail("SYS-4: logging out ends the login so the browser and a replayed cookie are treated as a visitor", { annotation: { type: "expected to fail", description: "Milestone 2 slice 4 builds profile page" } }, async ({ browser, context, page }) => {
  await logIn(page, DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  const cookies = await context.cookies();
  const loginCookie = cookies.find((cookie) => cookie.name === "hcs_login");
  expect(loginCookie).toBeDefined();

  await logOut(page);
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login/);

  const replayContext = await browser.newContext();
  try {
    if (loginCookie === undefined) {
      throw new Error("Expected hcs_login cookie to be set");
    }
    await replayContext.addCookies([loginCookie]);
    const replayPage = await replayContext.newPage();
    await replayPage.goto("/profile");
    await expect(replayPage).toHaveURL(/\/login/);
  } finally {
    await replayContext.close();
  }
});
