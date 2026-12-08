import { test, expect, type Page } from "playwright/test";

type Role = "admin" | "student" | "consultant";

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

async function mockApi(page: Page, role: Role) {
  const user = { ...SESSION_USER, role };
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        session: { id: "s-e2e-1", userId: user.id, expiresAt: "2030-01-01T00:00:00.000Z", token: "e2e-token" },
        user,
      }),
    }),
  );
  await page.route("**/api/v1/**", (route) => {
    const url = route.request().url();
    let body: unknown = EMPTY_PAGE;
    if (/required-documents|document-types/.test(url)) body = [];
    if (/me\/consultant/.test(url)) body = { id: "c-1", firstName: "Demo", lastName: "Advisor" };
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
}

const HOME: Record<Role, string> = {
  admin: "/dashboard/admin",
  consultant: "/dashboard/danisman",
  student: "/dashboard/applications",
};

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

const aside = (page: Page) => page.locator("aside#dashboard-navigation");

test.describe("sidebar shell (AKK-680)", () => {
  test("desktop: 256px left sidebar, no horizontal top nav, skip link first", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin");
    await expect(aside(page)).toBeVisible();
    const box = await aside(page).boundingBox();
    expect(Math.abs((box?.width ?? 0) - 256)).toBeLessThanOrEqual(1);
    expect(box?.x).toBe(0);
    expect(box?.height).toBeGreaterThanOrEqual(899);
    // hamburger is hidden on desktop
    await expect(page.locator('button[aria-controls="dashboard-navigation"]')).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /içeriğe geç|skip to content|zum inhalt/i })).toBeFocused();
  });

  test("desktop: collapse toggles a 72px rail and survives reload", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin");
    const toggle = aside(page).locator("button[aria-pressed]");
    await toggle.click();
    await expect.poll(async () => (await aside(page).boundingBox())?.width).toBeCloseTo(72, 0);
    expect(await page.evaluate(() => localStorage.getItem("cm.sidebar.collapsed"))).toBe("1");
    const errors: string[] = [];
    page.on("console", (m) => {
      if (/hydrat/i.test(m.text())) errors.push(m.text());
    });
    await page.reload();
    await expect.poll(async () => (await aside(page).boundingBox())?.width).toBeCloseTo(72, 0);
    await aside(page).locator("button[aria-pressed]").click();
    await expect.poll(async () => (await aside(page).boundingBox())?.width).toBeCloseTo(256, 0);
    expect(errors).toEqual([]);
  });

  test("tablet: 72px rail, hamburger opens full sidebar with scrim", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await mockApi(page, "consultant");
    await page.goto("/dashboard/danisman");
    await expect(aside(page)).toBeVisible();
    expect(Math.abs(((await aside(page).boundingBox())?.width ?? 0) - 72)).toBeLessThanOrEqual(1);
    const trigger = page.locator('button[aria-controls="dashboard-navigation"]');
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect.poll(async () => (await aside(page).boundingBox())?.width ?? 0, { timeout: 5000 }).toBeCloseTo(288, 0);
    await expect(page.getByTestId("dashboard-scrim")).toBeVisible();
  });

  test("mobile drawer: focus moves in, Tab is trapped, Esc closes and restores focus", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin");
    await expect(aside(page)).toBeHidden();
    const trigger = page.locator('button[aria-controls="dashboard-navigation"]');
    await trigger.click();
    await expect(aside(page)).toHaveAttribute("role", "dialog");
    await expect(aside(page).getByRole("button", { name: /menüyü kapat|close menu|menü schließen/i })).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    for (let i = 0; i < 20; i++) await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("#dashboard-navigation"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("mobile drawer closes on scrim click and on link choice", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin");
    const trigger = page.locator('button[aria-controls="dashboard-navigation"]');
    await trigger.click();
    await page.mouse.click(380, 400);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await aside(page).locator('a[href="/dashboard/admin/courses"]').click();
    await expect(page).toHaveURL(/\/dashboard\/admin\/courses/);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  for (const [role, count] of [["admin", 11], ["consultant", 7], ["student", 8]] as const) {
    test(`${role} sees exactly ${count} nav links and one aria-current`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await mockApi(page, role);
      await page.goto(HOME[role]);
      const links = aside(page).locator("nav a");
      await expect(links).toHaveCount(count);
      await expect(aside(page).locator('nav a[aria-current="page"]')).toHaveCount(1);
      const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      if (role !== "admin") expect(hrefs.some((h) => h?.includes("/admin"))).toBe(false);
      if (role === "student") expect(hrefs.some((h) => h?.includes("danisman"))).toBe(false);
    });
  }

  test("nested admin route marks only its parent item active", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin/courses");
    const current = aside(page).locator('nav a[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveAttribute("href", "/dashboard/admin/courses");
  });

  test("user menu offers profile + logout and closes on Escape", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockApi(page, "admin");
    await page.goto("/dashboard/admin");
    const trigger = page.locator('header button[aria-haspopup="menu"]');
    await trigger.click();
    await expect(page.getByRole("menuitem")).toHaveCount(2);
    await expect(page.locator("header [data-dashboard-logout]")).toBeVisible();
    await expect(page.locator("aside [data-dashboard-logout]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menuitem")).toHaveCount(0);
  });

  test("no horizontal overflow on the overview pages at key widths", async ({ page }) => {
    for (const role of ["admin", "consultant", "student"] as const) {
      await mockApi(page, role);
      const url = role === "admin" ? "/dashboard/admin" : role === "consultant" ? "/dashboard/danisman" : "/dashboard";
      for (const width of [360, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(url);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(await overflow(page), `${role} @ ${width}`).toBeLessThanOrEqual(1);
      }
      await page.unrouteAll();
    }
  });

  test("overview pages show an error banner with retry when the API fails", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockApi(page, "admin");
    await page.route("**/api/v1/**", (route) => route.fulfill({ status: 500, body: "{}" }));
    await page.goto("/dashboard/admin");
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /tekrar dene|try again|erneut versuchen/i }).first()).toBeVisible();
  });
});
