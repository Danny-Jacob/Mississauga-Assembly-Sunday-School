import { expect, test } from "@playwright/test";

test("public pages and CMS fit mobile, tablet and desktop widths", async ({ page }) => {
  test.setTimeout(180000);
  const response = await page.request.post("/api/auth/login", {
    headers: { "X-Sunday-School": "web" },
    data: { username: process.env.E2E_ADMIN_USER, password: process.env.E2E_ADMIN_PASS },
  });
  expect(response.ok()).toBe(true);
  const routes = ["/", "/lessons", "/lessons/good-samaritan", "/challenges", "/challenges/neighbour-verse", "/events", "/events/garden-of-kindness", "/about", "/prayer", "/questions", "/admin", ...["lessons","challenges","events","teachers","faqs","questions","prayers","settings","accounts","lessons/new","challenges/new","events/new","teachers/new","faqs/new"].map(p => "/admin/" + p)];
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator(".loading")).toHaveCount(0);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, route + " at " + width).toBeLessThanOrEqual(1);
    }
  }
  await page.goto("/admin/accounts");
  const opener = page.getByRole("button", {name:"Add account"});
  await opener.click();
  await page.getByRole("dialog").getByRole("button",{name:"Back",exact:true}).click();
  await expect(opener).toBeFocused();
  await page.goto("/admin/settings");
  await page.getByLabel("Public page",{exact:true}).selectOption("prayer");
  await page.getByLabel("Page heading",{exact:true}).fill("Prayer together");
  await page.getByRole("button",{name:"Save site settings"}).click();
  await expect(page.getByText("Website settings saved.")).toBeVisible();
  await page.goto("/prayer");
  await expect(page.getByRole("heading",{name:"Prayer together"})).toBeVisible();
  await page.goto("/admin/settings");
  await page.getByLabel("Public page",{exact:true}).selectOption("prayer");
  await page.getByLabel("Page heading",{exact:true}).fill("");
  await page.getByRole("button",{name:"Save site settings"}).click();
  await expect(page.getByText("Website settings saved.")).toBeVisible();
  await page.goto("/admin/settings/invalid");
  await expect(page.getByRole("heading",{name:"Page unavailable"})).toBeVisible();
});
