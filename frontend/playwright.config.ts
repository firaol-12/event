import { defineConfig, devices } from "@playwright/test";
/**
 * Browser tests against a running site (frontend on :3000, API on :4000, seeded database).
 * Start them first: `npm run db:start`, the API and `next start`, then `npm run test:e2e -w frontend`.
 * Set E2E_BASE_URL to test another address.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  // The bookings test and the demo sign-in share one account, so run one file at a time
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "laptop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 800 } } },
    { name: "phone", use: { ...devices["Pixel 7"], browserName: "chromium" } },
  ],
});
