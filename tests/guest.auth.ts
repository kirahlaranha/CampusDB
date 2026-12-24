import { test, expect } from "@playwright/test";

for (const path of ["/dashboard", "/admin"]) {
  test(`Guests visiting ${path} go to login`, async ({ page }) => {
    await page.goto(path);

    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/login" &&
        url.searchParams.get("next") === path
    );

    await expect(
      page.locator('input[type="password"]')
    ).toBeVisible();
  });
}

test("Guests can view the student portal", async ({ page }) => {
  await page.goto("/portal");

  await expect(page).toHaveURL("/portal");

  await expect(
    page.getByRole("heading", { level: 1 })
  ).toHaveText(/Campus Postings & Recruitments/i);
});
