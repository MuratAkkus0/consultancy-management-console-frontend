import { test, expect, type Page } from "playwright/test";

const SESSION_USER = {
  id: "u-e2e-1",
  email: "demo.user@example.com",
  emailVerified: true,
  firstName: "Demo",
  lastName: "User",
  name: "Demo User",
  image: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const EMPTY_PAGE = {
  data: [],
  pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
};

async function mockApi(page: Page, role: "admin" | "student" | "consultant") {
  const user = { ...SESSION_USER, role };
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        session: {
          id: "s-e2e-1",
          userId: user.id,
          expiresAt: "2030-01-01T00:00:00.000Z",
          token: "e2e-token",
        },
        user,
      }),
    }),
  );
  await page.route("**/api/v1/**", (route) => {
    const url = route.request().url();
    let body: unknown = EMPTY_PAGE;
    if (/required-documents|document-types/.test(url)) body = [];
    if (/me\/consultant/.test(url)) {
      body = { id: "c-1", firstName: "Demo", lastName: "Advisor" };
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("public redesign smoke", () => {
  test("landing keeps its navigation, hero and primary call to action", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("header nav a").first()).toBeVisible();
    await expect(page.locator(".l-hero")).toBeVisible();
    await expect(page.locator(".l-btn-primary").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("landing stays usable on a phone viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("login form keeps every input and its label", async ({ page }) => {
    await page.goto("/auth/login");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    const unlabelled = await page.evaluate(() =>
      Array.from(document.querySelectorAll("input")).filter(
        (input) =>
          !(input.labels && input.labels.length) &&
          !input.getAttribute("aria-label") &&
          !input.getAttribute("aria-labelledby"),
      ).length,
    );
    expect(unlabelled).toBe(0);
    await expectNoHorizontalOverflow(page);
  });

  test("register form keeps the required account fields", async ({ page }) => {
    await page.goto("/auth/register");
    await expect(page.locator('input[type="text"]')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(2);
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("dashboard redesign smoke", () => {
  test("admin shell renders its navigation and content", async ({ page }) => {
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const navLinks = page.locator("nav a");
    await expect(navLinks.first()).toBeVisible();
    expect(await navLinks.count()).toBeGreaterThanOrEqual(8);
    await expectNoHorizontalOverflow(page);
  });

  test("mobile dashboard opens the navigation drawer", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin");
    const trigger = page.locator('button[aria-controls="dashboard-navigation"]');
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expectNoHorizontalOverflow(page);
  });
});
