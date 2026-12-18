import { defineConfig } from "@playwright/test";

const externalBaseUrl = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: externalBaseUrl || "http://127.0.0.1:3099",
    trace: "on-first-retry",
  },
  webServer: externalBaseUrl
    ? undefined
    : {
        command: "npx next start -p 3099",
        url: "http://127.0.0.1:3099",
        reuseExistingServer: false,
        timeout: 30_000,
      },
});
