import { defineConfig, devices } from "@playwright/test";
import { E2E_CRON_SECRET, E2E_DATABASE_URL, E2E_PORT } from "./e2e/env";

/**
 * End-to-end tests run a dedicated dev server against an isolated database that is reset and
 * seeded (verified content + clearly-labelled demo rates) by e2e/global-setup.ts.
 * Set E2E_BASE_URL to test an already-running deployment instead.
 */
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${E2E_PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /(public|booking)\.spec\.ts/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npx next dev --port ${E2E_PORT}`,
        url: `http://localhost:${E2E_PORT}/admin/login`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        env: {
          DATABASE_URL: E2E_DATABASE_URL,
          SITE_URL: `http://localhost:${E2E_PORT}`,
          SESSION_SECRET: "e2e-session-secret-that-is-long-enough-0123456789",
          CRON_SECRET: E2E_CRON_SECRET,
          // Payments and email deliberately off: the request-mode path is exercised.
          PAYSTACK_SECRET_KEY: "",
          RESEND_API_KEY: "",
        },
      },
});
