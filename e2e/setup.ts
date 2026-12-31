import type { Page } from "@playwright/test";
import { expect } from "./test";

// Steps that more than one file needs, on the real app with a made-up Supabase.

export const number = (page: Page) => page.locator("main strong").first();
export const quickAdd = (page: Page) => page.locator("input[name=quick-add]");

/** Every page opened from now on starts in Filipino. */
export const inFilipino = (page: Page) =>
  page.addInitScript(() => localStorage.setItem("language", "fil"));

/** On a phone these pages are behind "More". */
export async function openMore(page: Page, name: string) {
  const link = page.getByRole("link", { name, exact: true }).filter({ visible: true });
  const more = page.getByRole("link", { name: "More" });
  if (await more.isVisible()) await more.click();
  const href = await link.getAttribute("href");
  await link.click();
  // The old page stays until the new one is ready.
  await page.waitForURL(`**${href}`);
}

export async function register(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Name").fill("Ana");
  await page.getByLabel("Email").fill(`ana-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill("mahabang-password");
  await page.getByLabel(/confirm|repeat|again/i).fill("mahabang-password");
  await page.getByRole("button", { name: /create|sign up/i }).click();
  await expect(page.getByRole("heading", { name: /How much can you spend/ })).toBeVisible();
}

/** Pay in 10 days and 1,000 in cash, so the number is 100. */
export async function setUp(page: Page) {
  await register(page);
  await page.getByLabel("It varies").check();
  const until = await page.evaluate(() => {
    const last = new Date(Date.now() + 9 * 864e5);
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(last);
  });
  await page.getByLabel(/Until when/).fill(until);
  await page.getByLabel("Cash (₱)", { exact: true }).fill("1000");
  await page.getByRole("button", { name: "Show my number" }).click();
  await expect(number(page)).toContainText("100");
}

/** From now on every page opens like on a phone that never had Trackr. */
export const keepNothing = (page: Page) =>
  page.addInitScript(() => void indexedDB.deleteDatabase("trackr"));
