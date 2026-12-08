import { defineConfig } from "@playwright/test";
import workshop from "./playwright.config.js";

export default defineConfig({
  testDir: "./test/compat",
  fullyParallel: true,
  workers: process.env.REGEX_TEST_WORKERS ? workshop.workers : 1,
  reporter: "list",
  use: {
    baseURL: workshop.use.baseURL,
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    { name: "firefox", use: { browserName: "firefox", viewport: { width: 1280, height: 800 } } },
    {
      name: "webkit",
      // The bundled WebKit process can crash while tearing down a module worker.
      // A retry starts a fresh browser and Playwright still reports the flake.
      retries: 1,
      use: { browserName: "webkit", viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: workshop.webServer,
});
