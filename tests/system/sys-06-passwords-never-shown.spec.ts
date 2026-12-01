import { expect, test } from "@playwright/test";
import { DEMO_STAFF } from "../support/starting-data";
import { logIn, logOut, register } from "../support/store-pages";
import { setUpStore } from "../support/store-setup";

test.beforeEach(() => {
  setUpStore();
});

// Milestone 7 extends this check to every staff page once they exist.
test.fail("SYS-6: an account's password never appears in the staff overview or its responses", { annotation: { type: "expected to fail", description: "Milestone 2 slice 2 builds registration" } }, async ({ page }) => {
  await register(page, "Jo Lee", "jo@example.com", "kettle-tea-42");
  await logOut(page);
  await logIn(page, DEMO_STAFF.email, DEMO_STAFF.password);

  const responseBodies: string[] = [];
  page.on("response", async (response) => {
    try {
      const contentType = response.headers()["content-type"] ?? "";
      if (contentType.includes("text") || contentType.includes("json") || contentType.includes("rsc")) {
        responseBodies.push(await response.text());
      }
    } catch {
      // Ignore responses whose body is unavailable after navigation.
    }
  });

  await page.goto("/staff");
  await expect(page).toHaveURL(/\/staff$/);
  const pageText = await page.locator("body").innerText();
  expect(pageText).not.toContain("kettle-tea-42");
  for (const body of responseBodies) {
    expect(body).not.toContain("kettle-tea-42");
  }
});
