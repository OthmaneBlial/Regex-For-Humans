import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4175";
const channel = process.env.CI ? "chromium" : "chrome";
const workers = process.env.REGEX_TEST_WORKERS;

export default defineConfig({
  testDir: "./test/browser",
  fullyParallel: false,
  // Half the local cores: 764 workshop checks pass in about 11 minutes instead of about two hours.
  workers: workers ? Number(workers) : process.env.CI ? 1 : "50%",
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    channel,
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "mobile",
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    command: "npm run build && node scripts/serve-dist.js 4175",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
