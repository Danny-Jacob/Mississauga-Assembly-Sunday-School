import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function signIn(page: Page, role: "ADMIN" | "TEACHER") {
  await page.goto("/staff");
  await page
    .getByLabel("Username", { exact: true })
    .fill(process.env["E2E_" + role + "_USER"]!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env["E2E_" + role + "_PASS"]!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
}
async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Staff sign in" }),
  ).toBeVisible();
}
test("keyboard navigation, mobile menu, responsive layouts and public route smoke check", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "This week at Sunday School" }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Challenges", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Memory challenges", exact: true }),
  ).toBeVisible();
  for (const [url, title] of [
    ["/", "Little hearts,"],
    ["/lessons", "Weekly Bible lessons"],
    ["/lessons/good-samaritan", "The Good Samaritan"],
    ["/events", "Events & gallery"],
    ["/events/garden-of-kindness", "Vacation Bible School"],
    ["/about", "Our Sunday School"],
    ["/prayer", "Prayer Corner"],
    ["/questions", "Bible Q&A"],
    ["/staff", "Staff sign in"],
  ]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(title);
    await expect(page.locator(".loading")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});
test("lesson search, filtering, printable resource and gallery dialog", async ({
  page,
}) => {
  await page.goto("/lessons");
  await page.getByRole("searchbox").fill("Samaritan");
  await expect(page.locator(".content-card")).toHaveCount(1);
  await page.getByLabel("All age groups").selectOption("Ages 4–6");
  await expect(page.getByText("No results.", { exact: false })).toBeVisible();
  await page.getByLabel("All age groups").selectOption("");
  await page.getByRole("heading", { name: "The Good Samaritan" }).click();
  const resource = page.getByRole("link", { name: /family discussion sheet/i });
  await expect(resource).toBeVisible();
  const href = await resource.getAttribute("href");
  expect((await page.request.get(href!)).status()).toBe(200);
  await page.goto("/events/garden-of-kindness");
  await page
    .getByRole("button", { name: /Enlarge/i })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("all six anonymous challenge forms can be completed", async ({ page }) => {
  for (const [id, type] of [
    ["neighbour-verse", "blanks"],
    ["mercy-in-action", "choice"],
    ["order-the-story", "sequence"],
    ["soil-pairs", "match"],
    ["who-stopped", "boolean"],
    ["bread-words", "words"],
  ]) {
    await page.goto("/challenges/" + id);
    const check = page.getByRole("button", { name: "Check my answers" });
    await expect(check).toBeVisible();
    if (type === "blanks") {
      await check.click();
      await expect(page.getByText("Give this one another try.")).toBeVisible();
      await page.getByLabel("Missing word 1").fill("love");
      await page.getByLabel("Missing word 2").fill("thyself");
    }
    if (type === "choice") {
      await page.getByLabel("Tended his wounds").check();
      await page.getByLabel("Took him to an inn").check();
    }
    if (type === "sequence") {
      const order = [
        "A traveller was hurt",
        "A Samaritan stopped",
        "The traveller was taken to an inn",
      ];
      for (let i = 0; i < order.length; i++) {
        let index = (
          await page.locator(".sort-list li span").allTextContents()
        ).indexOf(order[i]);
        while (index > i) {
          await page
            .getByRole("button", { name: "Move " + order[i] + " up" })
            .click();
          index--;
        }
      }
    }
    if (type === "match") {
      await page
        .getByLabel("The path", { exact: true })
        .selectOption("Birds ate the seed");
      await page
        .getByLabel("Among thorns", { exact: true })
        .selectOption("Thorns choked the plants");
      await page
        .getByLabel("Good soil", { exact: true })
        .selectOption("The plants produced a crop");
    }
    if (type === "boolean")
      await page.getByLabel("True", { exact: true }).check();
    if (type === "words") {
      await page.getByRole("button", { name: "day", exact: true }).click();
      await page.getByRole("button", { name: "bread", exact: true }).click();
    }
    await check.click();
    await expect(
      page.getByRole("dialog", { name: "You did it!" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Return to lesson" }).click();
    await expect(page).toHaveURL(/\/lessons\//);
  }
});
test("question moderation and private prayer from visitor through administrator review", async ({
  page,
}) => {
  await page.goto("/prayer");
  await page.getByLabel("Submit anonymously").check();
  await page
    .getByRole("textbox", { name: "Prayer request" })
    .fill("Please remember our family on our journey.");
  await page.getByLabel("I agree to this use of my submission.").check();
  await page.getByRole("button", { name: "Send private request" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Your prayer request has been received.",
    }),
  ).toBeVisible();
  await page.goto("/questions");
  await page.getByLabel("Name (optional)").fill("Private test sender");
  await page
    .getByRole("textbox", { name: "Your question" })
    .fill("What does it mean to show mercy?");
  await page.getByLabel("I agree to this use of my submission.").check();
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Your question has been sent for review.",
    }),
  ).toBeVisible();
  expect(
    (await page.locator(".faq").allTextContents()).join(" "),
  ).not.toContain("What does it mean to show mercy?");
  await signIn(page, "ADMIN");
  await page
    .getByRole("link", { name: "Prayer requests", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Review", exact: true })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Please remember our family",
  );
  await page.getByLabel("Status", { exact: true }).selectOption("handled");
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Question moderation" }).click();
  await page
    .getByRole("button", { name: "Review", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Answer", { exact: true })
    .fill("Read Luke 10:25–37 and discuss how the Samaritan helped.");
  await page.getByLabel("Status", { exact: true }).selectOption("approved");
  await page.getByRole("button", { name: "Approve & publish" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await signOut(page);
  await page.goto("/questions");
  await page
    .getByText("What does it mean to show mercy?", { exact: true })
    .click();
  await expect(
    page.getByText("Read Luke 10:25–37 and discuss how the Samaritan helped."),
  ).toBeVisible();
  await expect(page.getByText("Private test sender")).toHaveCount(0);
});
test("teacher draft, administrator publication and staff route protection on mobile", async ({
  page,
}) => {
  await page.goto("/teacher");
  await expect(
    page.getByRole("heading", { name: "Staff sign in" }),
  ).toBeVisible();
  await signIn(page, "TEACHER");
  await page.goto("/admin/prayers");
  await expect(page).toHaveURL(/\/teacher$/);
  await expect(
    page.getByRole("link", { name: "Prayer requests", exact: true }),
  ).toHaveCount(0);
  await page.goto("/teacher/lessons/good-samaritan/copy");
  await page
    .getByLabel("Title", { exact: true })
    .fill("A lesson prepared for review");
  await page.getByLabel("Editorial status").selectOption("review");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(
    page.getByRole("link", { name: "A lesson prepared for review" }),
  ).toBeVisible();
  await signOut(page);
  await signIn(page, "ADMIN");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Workspace navigation" }).click();
  await page.getByRole("link", { name: "Lessons", exact: true }).click();
  await page
    .getByRole("link", { name: "A lesson prepared for review" })
    .click();
  await expect(page.getByRole("heading", { name: "Edit lesson" })).toBeVisible();
  await page.getByLabel("Editorial status", { exact: true }).selectOption("published");
  await page.getByRole("button", { name: "Save & publish" }).click();
  await expect(
    page.getByRole("heading", { name: "Lessons", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto("/lessons");
  await expect(
    page.getByRole("heading", { name: "A lesson prepared for review" }),
  ).toBeVisible();
});
test("challenge builder supports sequence editing and an interactive preview before saving", async ({
  page,
}) => {
  await signIn(page, "ADMIN");
  await page.goto("/admin/challenges/order-the-story");
  await page.getByRole("button", { name: "Move item 2 up" }).click();
  await page.getByRole("button", { name: "Preview challenge" }).click();
  await expect(
    page.getByRole("dialog", { name: "Challenge preview" }),
  ).toBeVisible();
  await expect(page.locator(".sort-list li")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Move item 2 up" }).click();
  await page.getByRole("button", { name: "Save & publish" }).click();
  await expect(
    page.getByRole("heading", { name: "Challenges", exact: true }),
  ).toBeVisible();
});
test("selected public and staff pages pass automated WCAG A/AA checks", async ({
  page,
}) => {
  for (const url of [
    "/",
    "/lessons/good-samaritan",
    "/challenges/neighbour-verse",
    "/questions",
    "/prayer",
    "/staff",
    "/about",
  ]) {
    await page.goto(url);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator(".loading")).toHaveCount(0);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
      url,
    ).toEqual([]);
  }
  await signIn(page, "ADMIN");
  await page.goto("/admin/lessons/good-samaritan");
  await page.getByLabel("Title", { exact: true }).waitFor();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});
