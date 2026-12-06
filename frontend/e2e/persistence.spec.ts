import { test, expect, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";

async function signIn(page: Page) {
  await page.goto("/staff");
  await page.getByLabel("Username", { exact: true }).fill(process.env.E2E_ADMIN_USER!);
  await page.getByLabel("Password", { exact: true }).fill(process.env.E2E_ADMIN_PASS!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
}

const forms = [
  { kind: "teachers", label: "Teacher name", index: "/about", fields: { "Teaching role": "Reading helper", "Short biography": "Leads a weekly family reading circle." } },
  { kind: "faqs", label: "Question", index: "/questions", fields: { Answer: "Read the surrounding verses with a partner." } },
  { kind: "lessons", label: "Title", index: "/lessons", fields: { "Bible passage": "Ruth 2", "Main theme": "Kindness", Introduction: "Read about the harvest.", "Full lesson or summary": "Discuss how Boaz makes a newcomer welcome." } },
  { kind: "events", label: "Title", index: "/events", fields: { Description: "Meet in the fellowship hall to read Ruth together." } },
  { kind: "challenges", label: "Title", index: "/challenges", fields: { "Bible reference": "Ruth 2", Instructions: "Decide if the statement is true.", "Question or verse": "Ruth gathered grain." } },
] as const;

test("editorial records complete the publication lifecycle in every dashboard library", async ({ page }) => {
  test.setTimeout(360000);
  await signIn(page);
  for (const { kind, label, index, fields } of forms) {
    await test.step(kind, async () => {
      const library = "/admin/" + kind;
      const title = "Reading circle " + kind;
      await page.goto(library + "/new");
      await page.getByLabel(label, { exact: true }).fill(title);
      if (kind === "challenges") {
        await page.getByLabel("Challenge type").selectOption("boolean");
        await page.getByLabel("Correct answer").selectOption("True");
      }
      for (const [field, value] of Object.entries(fields)) {
        await page.getByLabel(field, { exact: true }).fill(value);
      }
      await page.getByRole("button", { name: "Save changes" }).click();
      const draft = page.getByRole("link", { name: title, exact: true });
      await expect(draft).toBeVisible();
      const editPath = (await draft.getAttribute("href"))!;
      const publicApi = "/api/public/" + kind + "/" + editPath.split("/").pop();
      expect((await page.request.get(publicApi)).status()).toBe(404);
      await draft.click();
      await page.getByLabel("Editorial status").selectOption("published");
      await page.getByRole("button", { name: "Save & publish" }).click();
      await expect(draft).toBeVisible();
      await page.goto(index);
      await expect(page.getByText(title, { exact: true }).first()).toBeVisible();
      await page.goto(editPath);
      const revised = title + " revised";
      await page.getByLabel(label, { exact: true }).fill(revised);
      await page.getByRole("button", { name: "Save & publish" }).click();
      await expect(page.getByRole("link", { name: revised, exact: true })).toBeVisible();
      await page.goto(index);
      await expect(page.getByText(revised, { exact: true }).first()).toBeVisible();
      await page.goto(editPath);
      await page.getByLabel("Editorial status").selectOption("draft");
      await page.getByRole("button", { name: "Save changes" }).click();
      const row = page.locator(".records article").filter({ hasText: revised });
      await expect(row).toContainText("draft");
      expect((await page.request.get(publicApi)).status()).toBe(404);
      await page.reload();
      await row.getByRole("button", { name: "Delete", exact: true }).click();
      await page.getByRole("button", { name: "Delete record" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect((await page.request.get("/api/staff/content/" + kind + "/" + editPath.split("/").pop())).status()).toBe(404);
    });
  }
});

test("administrator manages a staff account, private requests and the homepage announcement", async ({ page }) => {
  test.setTimeout(120000);
  await signIn(page);
  await page.goto("/admin/accounts");
  await page.getByRole("button", { name: "Add account" }).click();
  const name = "reading-helper-" + randomBytes(4).toString("hex");
  await page.getByLabel("Username", { exact: true }).fill(name);
  await page.getByLabel("Password", { exact: true }).fill(randomBytes(20).toString("hex"));
  await page.getByRole("button", { name: "Save account" }).click();
  const account = page.locator(".records article").filter({ hasText: name });
  await account.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Active account").uncheck();
  await page.getByRole("button", { name: "Save account" }).click();
  await expect(account).toContainText("Inactive");
  await account.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete record" }).click();
  await expect(account).toHaveCount(0);
  for (const [section, phrase] of [["prayers", "We are thankful"], ["questions", "What time does our small group meet"]]) {
    await page.goto("/admin/" + section);
    await page.getByLabel("Search submissions").fill(phrase);
    const entry = page.locator(".records article").filter({ hasText: phrase });
    await entry.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete record" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(entry).toHaveCount(0);
  }
  await page.goto("/admin/settings");
  await page.getByLabel("Homepage announcement").fill("The reading circle meets after class.");
  await page.getByRole("button", { name: "Save site settings" }).click();
  await expect(page.getByText("Website settings saved.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("The reading circle meets after class.")).toBeVisible();
});
