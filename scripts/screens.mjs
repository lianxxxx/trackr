// Takes the landing page pictures from the demo. All of its data is made up.
// Run after a build: npm run screens
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const PORT = 3217;
const base = `http://localhost:${PORT}`;
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const laptop = { viewport: { width: 1280, height: 800 } };

const type = (label, text) => (page) => page.getByLabel(label).fill(text);
const SHOTS = [
  ["home-phone", phone, "/demo"],
  ["home-laptop", laptop, "/demo"],
  ["add-phone", phone, "/demo/transactions", type("Magdagdag ng gastos o pasok", "140 milktea gcash")],
  ["peligro-phone", phone, "/demo", (page) => page.getByLabel("Sitwasyon").selectOption("peligro")],
  ["bills-phone", phone, "/demo/bills"],
  ["singil-phone", phone, "/demo/utang", (page) => page.getByRole("button", { name: "Singilin" }).click()],
  ["insights-phone", phone, "/demo/insights"],
];

if (await fetch(base).catch(() => null)) {
  throw new Error(`Something else is already running on port ${PORT}.`);
}
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT], {
  stdio: "ignore",
});
const browser = await chromium.launch();
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(base).catch(() => null)) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const jobs = SHOTS.flatMap((shot) => ["light", "dark"].map((theme) => [...shot, theme]));
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [name, device, path, act, theme] = job.length === 5 ? job : [...job.slice(0, 3), null, job[3]];
      const context = await browser.newContext({
        ...device,
        deviceScaleFactor: 2,
        timezoneId: "Asia/Manila",
        storageState: {
          cookies: [],
          origins: [{ origin: base, localStorage: [{ name: "theme", value: theme }] }],
        },
      });
      const page = await context.newPage();
      // The same day every time, so new pictures only change when the app does.
      await page.clock.install({ time: new Date("2027-01-19T10:00:00+08:00") });
      await page.goto(base + path);
      await page.getByLabel("Magdagdag ng gastos o pasok").waitFor();
      await act?.(page);
      await page.addStyleTag({ content: "[data-demo-bar] { display: none !important }" });
      await page.evaluate(() => {
        document.activeElement?.blur();
        return document.fonts.ready;
      });
      await page.waitForTimeout(400);
      await sharp(await page.screenshot())
        .webp({ quality: 82 })
        .toFile(`public/screens/${name}-${theme}.webp`);
      await context.close();
    }
  };
  await Promise.all([work(), work(), work()]);
} finally {
  await browser.close();
  server.kill();
}
