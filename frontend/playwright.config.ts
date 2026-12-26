import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "browser-tests",
  forbidOnly: Boolean(process.env.CI),
  // Each page runs its own models, so two at once would only slow each other down.
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 60_000 },
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: { command: `npm start -- --port ${PORT}`, port: PORT },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "safari", use: devices["Desktop Safari"] },
    { name: "iphone", use: devices["iPhone 15"] },
  ],
});
