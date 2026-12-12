import { defineConfig } from "@playwright/test";
const url = "http://localhost:4173/LikeLog/";
export default defineConfig({
  testDir: "tests",
  webServer: { command: "npm run preview -- --port 4173 --strictPort", url },
  use: {
    baseURL: url,
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  },
  projects: [
    { name: "webkit", use: { browserName: "webkit" } },
    { name: "chrome", use: { browserName: "chromium", channel: "chrome" } },
  ],
});
