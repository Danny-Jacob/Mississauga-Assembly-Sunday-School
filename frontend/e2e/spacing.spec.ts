import { expect, test } from "@playwright/test";

const widths = [390, 768, 1280];

test("search icons leave room for text in public and staff search fields", async ({ page }) => {
  const login = await page.request.post("/api/auth/login", {
    headers: { "X-Sunday-School": "web" },
    data: {
      username: process.env.E2E_ADMIN_USER,
      password: process.env.E2E_ADMIN_PASS,
    },
  });
  expect(login.ok()).toBe(true);

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/lessons", "/events", "/challenges", "/admin/lessons", "/admin/accounts", "/admin/questions"]) {
      await page.goto(route);
      const search = page.getByRole("searchbox");
      await search.scrollIntoViewIfNeeded();
      const icon = await search.evaluate((input) => {
        const field = input.getBoundingClientRect();
        const mark = input.closest("label")!.querySelector("svg")!.getBoundingClientRect();
        const textEnd = field.right - parseFloat(getComputedStyle(input).paddingRight);
        return {
          textGap: mark.left - textEnd,
          rightInset: field.right - mark.right,
          x: mark.left + mark.width / 2,
          y: mark.top + mark.height / 2,
        };
      });
      expect(icon.textGap, route).toBeGreaterThan(4);
      expect(icon.rightInset, route).toBeGreaterThan(0);
      await page.mouse.click(icon.x, icon.y);
      await expect(search).toBeFocused();
    }
  }
});

test("each challenge question starts inside the padded card", async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/challenges/neighbour-verse");
    await expect(page.getByRole("group", { name: /^Question 1/ })).toBeVisible();
    const inset = await page.locator(".exercise").first().evaluate((card) => {
      const edge = card.getBoundingClientRect();
      const title = card.querySelector("legend")!.getBoundingClientRect();
      return { top: title.top - edge.top, left: title.left - edge.left };
    });
    expect(inset.top).toBeGreaterThanOrEqual(16);
    expect(Math.abs(inset.top - inset.left)).toBeLessThanOrEqual(1);
  }
});
