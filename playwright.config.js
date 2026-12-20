import { defineConfig, devices } from "@playwright/test";

const port = 4389;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./qa",
  workers: 1,
  timeout: 35_000,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${baseURL}/experience`,
  },
  projects: [
    {
      name: "desktop Chromium",
      testMatch: ["desktop.spec.js", "offer.spec.js"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        launchOptions: { args: ["--enable-unsafe-swiftshader"] },
      },
    },
    {
      name: "phone WebKit",
      testMatch: ["phone.spec.js", "offer.spec.js"],
      use: {
        ...devices["iPhone SE"],
        viewport: { width: 375, height: 667 },
      },
    },
  ],
});
