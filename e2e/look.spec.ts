import type { Page } from "@playwright/test";
import { inFilipino, quickAdd, setUp } from "./setup";
import { expect, test } from "./test";

const APP = ["", "/transactions", "/bills", "/utang", "/account", "/goals", "/insights", "/more"].map(
  (path) => `/demo${path}`,
);
/** These need a login. */
const PRIVATE = ["/settings", "/insights"];
const PUBLIC = ["/", "/login", "/register", "/forgot-password", "/privacy", "/nowhere"];

const WIDTHS = [320, 360, 390, 430, 767, 768, 899, 900, 1024, 1280, 1440, 1920];
const SIZES = [
  ...WIDTHS.map((width) => [width, 844, "16px"] as const),
  [844, 390, "16px"] as const,
  // Text at 200%.
  [390, 844, "32px"] as const,
];

/** Filipino words are longer. The landing and privacy pages have English only. */
const FILIPINO = [...APP, ...PRIVATE, "/login", "/register", "/forgot-password"];

async function open(page: Page, path: string, language = "en") {
  if (PRIVATE.includes(path)) {
    await setUp(page);
    await quickAdd(page).fill("30 kape");
    await quickAdd(page).press("Enter");
  }
  if (language === "fil") await inFilipino(page);
  await page.goto(path);
  if (path.startsWith("/demo") || PRIVATE.includes(path)) {
    await quickAdd(page).fill("1,234,567.89 napakahabangpangalanngbinilikonanaman gcash");
  } else {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
}

const everyWidth = [
  ...[...APP, ...PRIVATE, ...PUBLIC].map((path) => [path, "en"] as const),
  ...FILIPINO.map((path) => [path, "fil"] as const),
];

for (const [path, language] of everyWidth) {
  test(`${path} fits every width (${language})`, async ({ page }, info) => {
    test.skip(!info.project.name.endsWith("light"), "Sizes are the same in the dark.");
    test.skip(language === "fil" && info.project.name !== "phone-light", "This sets every width itself.");
    await open(page, path, language);
    if (language === "fil") await expect(page.locator("[lang=fil]").first()).toBeAttached();
    for (const [width, height, text] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.evaluate((px) => {
        document.documentElement.style.fontSize = px;
      }, text);
      const problems = await page.evaluate(() => {
        const found: string[] = [];
        const bar = document.querySelector("input[name=quick-add]")?.closest("form")?.getBoundingClientRect();
        if (bar && (bar.top < 0 || bar.bottom > window.innerHeight)) found.push("quick add is off screen");
        const wide = document.documentElement.scrollWidth - window.innerWidth;
        if (wide > 0) found.push(`page is ${wide}px too wide`);
        for (const el of document.querySelectorAll<HTMLElement>("body *")) {
          const box = el.getBoundingClientRect();
          if (box.width === 0 || el.closest(".sr-only, svg, nextjs-portal")) continue;
          const name = `${el.tagName} ${el.textContent?.trim().slice(0, 30)}`;
          // Cards you swipe through may wait off screen. The row itself may not.
          const swiped = el.parentElement?.closest("[data-swipe]");
          if (!swiped && (box.right > window.innerWidth + 1 || box.left < -1)) found.push(`off screen: ${name}`);
          // A link inside a sentence is as tall as its line.
          const inText = el.matches("a") && getComputedStyle(el).display === "inline";
          if (el.matches("a, button, input, select, summary") && !inText && (box.width < 24 || box.height < 24)) {
            found.push(`too small: ${name}`);
          }
          if (el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline" && !el.matches("input, select")) {
            found.push(`cut off: ${name}`);
          }
        }
        return found;
      });
      expect(problems, `${width}x${height}, text ${text}`).toEqual([]);
    }
  });
}

for (const path of [...APP, ...PRIVATE, ...PUBLIC]) {
  test(`${path} has text that is easy to read`, async ({ page }) => {
    await open(page, path);
    await page.waitForTimeout(400);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/look${path.replaceAll("/", "_")}-${test.info().project.name}.png` });
    const faint = await page.evaluate(() => {
      const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const rgba = (color: string) => {
        paint.clearRect(0, 0, 1, 1);
        paint.fillStyle = color;
        paint.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const light = ([r, g, b]: number[]) => {
        const [x, y, z] = [r, g, b].map((v) =>
          v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
        );
        return 0.2126 * x + 0.7152 * y + 0.0722 * z;
      };
      const found: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        if (el.closest(".sr-only, option, script, style, [aria-hidden=true], :disabled, next-route-announcer")) continue;
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
        if ((!hasText && !el.matches("input")) || el.getClientRects().length === 0) continue;
        const layers: number[][] = [];
        for (let e: HTMLElement | null = el; e; e = e.parentElement) {
          const color = rgba(getComputedStyle(e).backgroundColor);
          if (color[3] > 0) layers.push(color);
          if (color[3] === 1) break;
        }
        const back = layers.reverse().reduce(
          (under, over) => under.map((v, i) => over[i] * over[3] + v * (1 - over[3])),
          [255, 255, 255],
        );
        const style = getComputedStyle(el);
        const [a, b] = [light(rgba(style.color)), light(back)];
        const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const size = parseFloat(style.fontSize);
        const big = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        if (contrast < (big ? 3 : 4.5)) {
          found.push(`${contrast.toFixed(2)} ${el.tagName} ${el.textContent?.trim().slice(0, 30)}`);
        }
      }
      return found;
    });
    expect(faint).toEqual([]);
  });
}
