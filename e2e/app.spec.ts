import type { Page } from "@playwright/test";
import { expect, test } from "./test";

// The real app, on a made-up Supabase that runs the real migrations.

const number = (page: Page) => page.locator("main strong").first();
const quickAdd = (page: Page) => page.getByLabel("Magdagdag ng gastos o pasok");

/** On a phone these pages are behind "Iba pa". */
async function openMore(page: Page, name: string) {
  const link = page.getByRole("link", { name, exact: true }).filter({ visible: true });
  const more = page.getByRole("link", { name: "Iba pa" });
  if (await more.isVisible()) await more.click();
  await link.click();
}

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
  await openMore(page, "Accounts");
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
  await openMore(page, "Settings");
  await page.getByRole("button", { name: /Sahod at ipon/ }).click();
  await page.getByLabel(/Nakatabing ipon/).fill("500");
  await page.getByRole("button", { name: "I-save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Ngayon" }).filter({ visible: true }).click();
  await expect(number(page)).toContainText("50");
});

test("two phones tap Bayad na, and the bill is paid once", async ({ page, context }) => {
  await setUp(page);
  await page.getByRole("link", { name: "Bills" }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Dagdag bill" }).click();
  await page.getByLabel("Pangalan").fill("Internet");
  await page.getByLabel("Halaga (₱)").fill("400");
  await page.getByRole("button", { name: "I-save" }).click();
  const row = (p: Page) => p.locator("main li").filter({ hasText: "Internet" });
  await expect(row(page)).toContainText("Ngayon");

  const other = await context.newPage();
  await other.goto("/bills");
  await expect(row(other)).toContainText("Ngayon");
  for (const phone of [page, other]) {
    await phone.getByRole("button", { name: "Bayad na ang Internet?" }).click();
  }
  const confirm = (p: Page) => p.getByRole("dialog").getByRole("button", { name: "Bayad na" });
  await Promise.all([confirm(page).dblclick(), confirm(other).click()]);
  for (const phone of [page, other]) {
    await expect(phone.getByRole("dialog")).toHaveCount(0);
    await expect(row(phone)).not.toContainText("Ngayon");
  }
  await page.goto("/transactions");
  await expect(row(page)).toHaveCount(1);
  await page.goto("/account");
  await expect(page.locator("main li").filter({ hasText: "Cash" }).first()).toContainText("₱600");
});

test("utang and transfers move balances but are never spending", async ({ page }) => {
  await setUp(page);
  const cash = page.locator("main li").filter({ hasText: /^Cash/ }).first();
  await openMore(page, "Accounts");
  await page.getByRole("button", { name: "Add", exact: false }).first().click();
  await page.getByLabel("Account name").fill("GCash");
  await page.getByRole("dialog").getByLabel("Type").selectOption("ewallet");
  await page.getByLabel(/Current balance/).fill("0");
  await page.getByRole("dialog").getByRole("button", { name: "Add" }).click();
  await page.getByRole("button", { name: "Lipat pera" }).click();
  await page.getByLabel("Galing sa").selectOption({ label: "Cash" });
  await page.getByLabel("Papunta sa").selectOption({ label: "Cash" });
  await page.getByLabel("Magkano? (₱)").fill("300");
  await page.getByLabel(/Fee/).fill("15");
  await page.getByRole("button", { name: "Ilipat" }).click();
  await expect(page.getByText("Pick a different account.")).toBeVisible();
  await page.getByLabel("Papunta sa").selectOption({ label: "GCash" });
  await page.getByRole("button", { name: "Ilipat" }).click();
  await expect(cash).toContainText("₱685");
  await expect(page.locator("main li").filter({ hasText: "Cash papuntang GCash" })).toContainText("₱300");

  await page.getByRole("link", { name: "Utang", exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Dagdag utang" }).click();
  await page.getByLabel("Sino?", { exact: true }).fill("Bea");
  await page.getByLabel("Magkano? (₱)").fill("200");
  await page.getByLabel("Saan galing ang pera?").selectOption({ label: "Cash" });
  await page.getByRole("button", { name: "I-save" }).click();
  const bea = page.locator("main li").filter({ hasText: "Bea" });
  await expect(bea).toContainText("₱200");
  await bea.getByRole("button", { name: "May bayad" }).click();
  await page.getByLabel("Magkano? (₱)").fill("250");
  await page.getByRole("button", { name: "I-save" }).click();
  await expect(page.getByText("Only ₱200 is left.")).toBeVisible();
  await page.getByLabel("Magkano? (₱)").fill("50");
  await page.getByRole("button", { name: "I-save" }).click();
  await expect(bea).toContainText("₱150");

  await page.goto("/transactions");
  // The fee is the only entry.
  await expect(page.locator("main li")).toHaveCount(1);
  await expect(page.locator("main li")).toContainText("Transfer fee");
  await page.goto("/account");
  await expect(cash).toContainText("₱535");
});
