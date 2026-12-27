import { expect, test } from "@playwright/test";

test("home and navigation open the directory", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/CampusDB/);

  await expect(page).toHaveURL(/\/portal$/);
  await expect(page.getByRole("heading", { name: "Current Listings" })).toBeVisible();
  const menu = page.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Directory" })
    .click();

  await expect(page).toHaveURL(/\/organizations$/);
  await expect(page.getByRole("article").first()).toBeVisible();
});

test("search works by focus area, category and group, with a reset", async ({ page }) => {
  await page.goto("/organizations");

  const cards = page.getByRole("article");
  await expect(cards.first()).toBeVisible();
  const originalCount = await cards.count();

  const search = page.getByRole("searchbox", { name: "Search organizations" });
  await search.fill(" software DEVELOPMENT ");
  await expect(page.getByRole("link", { name: /ACM Manipal/ })).toBeVisible();
  await search.clear();
  await page
    .getByRole("combobox", { name: "Interest", exact: true })
    .selectOption("Software Development");
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("Student Chapter");
  await expect(page.getByRole("link", { name: /ACM Manipal/ })).toBeVisible();
  await page.getByRole("button", { name: "Non-Technical Clubs", exact: true }).click();
  await expect(page.getByText("No matching organizations")).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(cards).toHaveCount(originalCount);
  await expect(page.getByRole("button", { name: "All organizations" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a student can find a group and open its profile using the keyboard", async ({ page }) => {
  await page.goto("/organizations");

  const cards = page.getByRole("article");
  await expect(cards.first()).toBeVisible();
  const originalCount = await cards.count();

  const group = page.getByRole("button", { name: "Major Student Projects" });
  await group.press("Enter");
  await expect(group).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("searchbox").fill("Formula");
  await page.getByRole("link", { name: "Formula Manipal" }).press("Enter");
  await expect(page).toHaveURL(/\/organizations\/formula-manipal$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Formula Manipal");
  await page.getByRole("link", { name: /Back to directory/ }).click();
  await expect(cards).toHaveCount(originalCount);
});

test("every card links to its own profile", async ({ page }) => {
  await page.goto("/organizations");

  const cards = page.getByRole("article");
  await expect(cards.first()).toBeVisible();

  const profiles = await cards.getByRole("link").evaluateAll((links) =>
    links.map((link) => ({
      name: link.textContent?.trim() ?? "",
      path: link.getAttribute("href") ?? "",
    }))
  );

  expect(profiles).toHaveLength(await cards.count());

  for (const profile of profiles) {
    expect(profile.path).toMatch(/^\/organizations\/[^/]+$/);

    await page.goto(profile.path);

    await expect(
      page.getByRole("heading", { level: 1 })
    ).toHaveText(profile.name);
  }
});

test("missing profiles show the directory recovery link", async ({ page }) => {
  await page.goto("/organizations/does-not-exist");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Back to directory/ })).toHaveAttribute(
    "href",
    "/organizations",
  );
});

test("the old DronAid link redirects to the correct profile", async ({
  request,
}) => {
  const response = await request.get("/organizations/org-0075-slug", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers().location).toMatch(/\/organizations\/project-dronaid$/);
});

test("pages fit the viewport and render without client exceptions", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["/", "/home", "/organizations", "/organizations/ieee-aps"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.body.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
