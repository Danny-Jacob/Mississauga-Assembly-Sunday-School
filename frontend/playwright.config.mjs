import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";


for (const role of ["ADMIN", "TEACHER"]) {
  process.env["E2E_" + role + "_USER"] ||=
    role.toLowerCase() + "-" + randomBytes(5).toString("hex");
  process.env["E2E_" + role + "_PASS"] ||= randomBytes(22).toString("hex");
}
const origin = "http://127.0.0.1:5182";

export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  workers: 1,
  reporter: "list",
  outputDir: process.env.PW_ARTIFACTS || "test-results",
  use: {
    baseURL: origin,
    channel: process.env.E2E_BROWSER_CHANNEL || undefined,
    headless: true,
    viewport: { width: 1366, height: 900 },
    screenshot: "only-on-failure",
  },
  globalSetup: "./e2e/test-environment.mjs",
});
