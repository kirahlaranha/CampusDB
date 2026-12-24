import { test, expect, type Page } from "@playwright/test";
import { homedir } from "node:os";
import { join } from "node:path";
import { istDate, isExpired } from "../src/lib/deadlines";

test.beforeAll(() => {
  process.loadEnvFile(join(homedir(), "campusdb-tests.env"));
});

async function login(page: Page, account: string) {
  const email = process.env[account + "_EMAIL"];
  const password = process.env[account + "_PASSWORD"];

  if (!email || !password) {
    throw new Error("Missing credentials for " + account);
  }

  const path = account === "ADMIN" ? "/admin" : "/dashboard";

  await page.goto(path);

  await expect(page).toHaveURL(
    (url) =>
      url.origin === "http://localhost:3000" &&
      url.pathname === "/login"
  );

  await page.locator('input[type="email"]').fill(email);

  await page.locator('input[type="password"]').fill(password);

  await page.getByRole("button", { name: /sign in/i }).click();

  await expect(page).toHaveURL(path);
}

for (const club of ["CRYPTO", "MANAS"]) {
  test(`${club} can access its dashboard but not admin`, async ({
                                                                  page,
                                                                }) => {
    await login(page, club);

    const heading = page.getByRole("heading", { level: 1 });

    await expect(heading).toContainText(new RegExp(club, "i"));

    await page.reload();

    await expect(
      page.locator('input[name="title"]')
    ).toBeVisible();

    await page.goto("/admin");

    await expect(page).toHaveURL("/portal");

    await expect(
      page.locator('select[name="organizationId"]')
    ).toHaveCount(0);
  });
}

test("Super admin can access club assignments", async ({ page }) => {
  await login(page, "ADMIN");

  await expect(
    page.locator('select[name="organizationId"]')
  ).toBeVisible();
});

test("Posting title and summary enforce length limits", async ({
                                                                 page,
                                                               }) => {
  await login(page, "CRYPTO");

  for (const [selector, min, max] of [
    ['input[name="title"]', 3, 140],
    ['textarea[name="summary"]', 10, 400],
  ] as const) {
    const field = page.locator(selector);

    await expect(field).toHaveAttribute("maxlength", String(max));

    await field.pressSequentially("a".repeat(min - 1));

    expect(
      await field.evaluate((el) => el.matches(":invalid"))
    ).toBe(true);

    await field.pressSequentially("b");

    expect(
      await field.evaluate((el) => el.matches(":valid"))
    ).toBe(true);
  }
});

test("Deadline rejects yesterday and accepts today or blank", async ({
                                                                       page,
                                                                     }) => {
  await login(page, "MANAS");

  const field = page.locator('input[name="deadline"]');

  const today = istDate();
  const yesterday = istDate(new Date(Date.now() - 86400000));

  await expect(field).toHaveAttribute("min", today);

  await field.fill(yesterday);

  expect(
    await field.evaluate((el) => el.matches(":invalid"))
  ).toBe(true);

  for (const value of [today, ""]) {
    await field.fill(value);

    expect(
      await field.evaluate((el) => el.matches(":valid"))
    ).toBe(true);
  }
});

test("Expiry uses midnight IST and allows no deadline", () => {
  expect(
    istDate(new Date("2026-12-24T18:29:59Z"))
  ).toBe("2026-12-24");

  expect(
    istDate(new Date("2026-12-24T18:30:00Z"))
  ).toBe("2026-12-25");

  expect(isExpired(null)).toBe(false);

  expect(
    isExpired(istDate() + "T00:00:00+05:30")
  ).toBe(false);

  expect(
    isExpired(new Date(Date.now() - 86400000).toISOString())
  ).toBe(true);
});
