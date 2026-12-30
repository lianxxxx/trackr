import type { Page } from "@playwright/test";
import { expect, test } from "./test";

// The real app, on a made-up Supabase that runs the real migrations.

const number = (page: Page) => page.locator("main strong").first();
const quickAdd = (page: Page) => page.getByLabel("Magdagdag ng gastos o pasok");

async function register(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Name").fill("Ana");
  await page.getByLabel("Email").fill(`ana-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill("mahabang-password");
  await page.getByLabel(/confirm|repeat|again/i).fill("mahabang-password");
  await page.getByRole("button", { name: /create|sign up/i }).click();
  await expect(page.getByRole("heading", { name: /Magkano ang pwede/ })).toBeVisible();
}

/** Pay in 10 days and 1,000 in cash, so the number is 100. */
async function setUp(page: Page) {
  await register(page);
  await page.getByLabel("Hindi pare-pareho").check();
  const until = await page.evaluate(() => {
    const last = new Date(Date.now() + 9 * 864e5);
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(last);
  });
  await page.getByLabel(/Hanggang kailan/).fill(until);
  await page.getByLabel("Cash (₱)", { exact: true }).fill("1000");
  await page.getByRole("button", { name: "Ipakita ang number" }).click();
  await expect(number(page)).toContainText("100");
}

test("a new user gets the number from two questions, then adds a coffee in one line", async ({ page }) => {
  await register(page);
  await page.getByRole("button", { name: "Ipakita ang number" }).click();
  await expect(page.getByText("Maglagay ng kahit isa.")).toBeVisible();
  await page.getByLabel("GCash (₱)").fill("5000");
  await page.getByRole("button", { name: "Ipakita ang number" }).click();
  await expect(number(page)).toBeVisible();
  await page.reload();
  await expect(number(page)).toBeVisible();
  await quickAdd(page).fill("10 kape");
  await quickAdd(page).press("Enter");
  await expect(page.locator("main li").filter({ hasText: "Kape" })).toContainText("GCash");
});

test("entries, undo and balances are saved in the database", async ({ page }) => {
  await setUp(page);
  await quickAdd(page).fill("30 kape");
  await quickAdd(page).press("Enter");
  await quickAdd(page).fill("20 taho");
  await quickAdd(page).press("Enter");
  await expect(number(page)).toContainText("50");
  const gone = page.waitForResponse((r) => r.request().method() === "DELETE");
  await page.getByRole("button", { name: "Ibalik" }).click();
  await gone;
  await expect(number(page)).toContainText("70");
  await page.reload();
  await expect(number(page)).toContainText("70");
  // The database kept it off too, not only the screen.
  await expect(page.locator("main li").filter({ hasText: "Taho" })).toHaveCount(0);
  await page.getByRole("link", { name: "Accounts" }).filter({ visible: true }).click();
  await expect(page.locator("main li").filter({ hasText: "Cash" })).toContainText("₱970");
});

test("an entry that can't be saved is taken back, and the user is told", async ({ page }) => {
  await setUp(page);
  await page.route("**/rest/v1/transactions*", (route) =>
    route.request().method() === "POST" ? route.abort() : route.fallback(),
  );
  await quickAdd(page).fill("30 kape");
  await quickAdd(page).press("Enter");
  await expect(page.getByText(/Kape: Can't reach Trackr/)).toBeVisible();
  await expect(number(page)).toContainText("100");
  await expect(page.getByRole("button", { name: "Ibalik" })).toHaveCount(0);
});

test("the payday and savings can be changed later", async ({ page }) => {
  await setUp(page);
  await page.getByRole("link", { name: "Settings" }).filter({ visible: true }).click();
  await page.getByRole("button", { name: /Sahod at ipon/ }).click();
  await page.getByLabel(/Nakatabing ipon/).fill("500");
  await page.getByRole("button", { name: "I-save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Ngayon" }).filter({ visible: true }).click();
  await expect(number(page)).toContainText("50");
});
