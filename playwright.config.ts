import { defineConfig } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// The app keeps the chosen theme in localStorage, so each project starts with one.
const theme = (value: "light" | "dark") => ({
  cookies: [],
  origins: [{ origin: baseURL, localStorage: [{ name: "theme", value }] }],
});
const phone = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};
const laptop = { viewport: { width: 1440, height: 900 } };

// Tests the production build: run `npm run build` first.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // Only e2e/offline.spec.ts lets it run. Everywhere else it would hide requests.
  use: { serviceWorkers: "block", baseURL, trace: "retain-on-failure", timezoneId: "Asia/Manila" },
  projects: [
    { name: "phone-light", use: { ...phone, storageState: theme("light") } },
    { name: "phone-dark", use: { ...phone, storageState: theme("dark") } },
    { name: "laptop-light", use: { ...laptop, storageState: theme("light") } },
    { name: "laptop-dark", use: { ...laptop, storageState: theme("dark") } },
  ],
  webServer: [
    {
      command: `npx next start -p ${PORT}`,
      url: baseURL,
      // Never reuse a server we did not start: it could be using real keys.
      reuseExistingServer: false,
    },
    {
      command: "node e2e/fake-supabase.mjs",
      url: "http://127.0.0.1:54321/ready",
      reuseExistingServer: false,
    },
  ],
});
