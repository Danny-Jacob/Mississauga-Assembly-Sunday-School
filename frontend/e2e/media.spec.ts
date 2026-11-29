import { test, expect } from "@playwright/test";
import path from "node:path";
test("publish an uploaded cover, gallery and video and open them from the public event", async ({
  page,
}) => {
  await page.goto("/staff");
  await page
    .getByLabel("Username", { exact: true })
    .fill(process.env.E2E_ADMIN_USER!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.E2E_ADMIN_PASS!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/events/new");
  await page.getByLabel("Title", { exact: true }).fill("Test family gallery");
  await page
    .getByLabel("Description", { exact: true })
    .fill("An event created during the browser test.");
  await page
    .getByLabel("Cover image", { exact: true })
    .setInputFiles(path.resolve("public/art/picnic-small.webp"));
  await expect(page.locator(".upload-thumb")).toHaveCount(1);
  await page
    .getByLabel("Image description", { exact: true })
    .fill("A picnic basket in a sunny glade.");
  await page.getByRole("button", { name: "Add gallery photograph" }).click();
  await page
    .getByLabel("Gallery image 1", { exact: true })
    .setInputFiles(path.resolve("public/art/garden-small.webp"));
  await expect(page.locator(".upload-thumb")).toHaveCount(2);
  await page
    .getByLabel("Photograph description", { exact: true })
    .fill("A seedling in the garden.");
  await page
    .getByLabel("Upload video", { exact: true })
    .setInputFiles(path.resolve("e2e/fixtures/garden.webm"));
  await expect(
    page.getByLabel("Video URL or uploaded path", { exact: true }),
  ).toHaveValue(/^\/api\/media\//);
  await page.getByLabel("Editorial status").selectOption("published");
  await page.getByRole("button", { name: "Save & publish" }).click();
  await expect(
    page.getByRole("heading", { name: "Events & galleries", exact: true }),
  ).toBeVisible();
  await page.goto("/events");
  await page.getByRole("heading", { name: "Test family gallery" }).click();
  await expect(
    page.getByAltText("A picnic basket in a sunny glade."),
  ).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
  await page.getByRole("button", { name: "Load video" }).click();
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((video: HTMLVideoElement) => video.readyState),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: /Enlarge A seedling/ }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "A seedling in the garden.",
  );
});
