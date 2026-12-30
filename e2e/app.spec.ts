import type { Page } from "@playwright/test";
import { keepNothing, number, openMore, quickAdd, register, setUp } from "./setup";
import { expect, test } from "./test";

// The real app, on a made-up Supabase that runs the real migrations.

test("a new user gets the number from two questions, then adds a coffee in one line", async ({ page }) => {
  await register(page);
  await page.getByRole("button", { name: "Show my number" }).click();
  await expect(page.getByText("Enter at least one.")).toBeVisible();
  await page.getByLabel("GCash (₱)").fill("5000");
  await page.getByRole("button", { name: "Show my number" }).click();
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
  await page.getByRole("button", { name: "Undo" }).click();
  await gone;
  await expect(number(page)).toContainText("70");
  await page.reload();
  await expect(number(page)).toContainText("70");
  // The database kept it off too, not only the screen.
  await expect(page.locator("main li").filter({ hasText: "Taho" })).toHaveCount(0);
  await openMore(page, "Accounts");
  await expect(page.locator("main li").filter({ hasText: "Cash" })).toContainText("₱970");
});

test("an entry the database refuses is taken back, and the user is told", async ({ page }) => {
  await setUp(page);
  await page.route("**/rest/v1/transactions*", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 409, json: { code: "23503", message: "no such account" } })
      : route.fallback(),
  );
  await quickAdd(page).fill("30 kape");
  await quickAdd(page).press("Enter");
  await expect(page.getByText(/Kape: That account no longer exists/)).toBeVisible();
  await expect(number(page)).toContainText("100");
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  // It is still there after closing the app, and can be let go.
  await page.reload();
  await expect(page.getByText("Not saved: Kape, ₱30.")).toBeVisible();
  await expect(number(page)).toContainText("100");
  await page.unroute("**/rest/v1/transactions*");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(number(page)).toContainText("70");
  await expect(page.getByText("Not saved")).toHaveCount(0);
});

test("the payday and savings can be changed later", async ({ page }) => {
  await setUp(page);
  await openMore(page, "Settings");
  await page.getByRole("button", { name: /Payday and savings/ }).click();
  await page.getByLabel(/Savings set aside/).fill("500");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Dashboard" }).filter({ visible: true }).click();
  await expect(number(page)).toContainText("50");
});

test("two phones tap Bayad na, and the bill is paid once", async ({ page, context }) => {
  await setUp(page);
  await openMore(page, "Bills");
  await page.getByRole("button", { name: "Add bill" }).click();
  await page.getByLabel("Bill name").fill("Internet");
  await page.getByLabel("Amount (₱)").fill("400");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const row = (p: Page) => p.locator("main li").filter({ hasText: "Internet" });
  await expect(row(page)).toContainText("Today");

  const other = await context.newPage();
  await other.goto("/bills");
  await expect(row(other)).toContainText("Today");
  for (const phone of [page, other]) {
    await phone.getByRole("button", { name: "Mark Internet as paid?" }).click();
  }
  const confirm = (p: Page) => p.getByRole("dialog").getByRole("button", { name: "Mark paid" });
  await Promise.all([confirm(page).dblclick(), confirm(other).click()]);
  for (const phone of [page, other]) {
    await expect(phone.getByRole("dialog")).toHaveCount(0);
    await expect(row(phone)).not.toContainText("Today");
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
  await page.getByRole("button", { name: "Transfer" }).click();
  await page.getByLabel("From", { exact: true }).selectOption({ label: "Cash" });
  await page.getByLabel("To", { exact: true }).selectOption({ label: "Cash" });
  await page.getByLabel("How much? (₱)").fill("300");
  await page.getByLabel(/Fee/).fill("15");
  await page.getByRole("button", { name: "Move money" }).click();
  await expect(page.getByText("Pick a different account.")).toBeVisible();
  await page.getByLabel("To", { exact: true }).selectOption({ label: "GCash" });
  await page.getByRole("button", { name: "Move money" }).click();
  await expect(cash).toContainText("₱685");
  await expect(page.locator("main li").filter({ hasText: "Cash to GCash" })).toContainText("₱300");

  await openMore(page, "Debts");
  await page.getByRole("button", { name: "Add debt" }).click();
  await page.getByLabel("Who?", { exact: true }).fill("Bea");
  await page.getByLabel("How much? (₱)").fill("200");
  await page.getByLabel("Which account did it come from?").selectOption({ label: "Cash" });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const bea = page.locator("main li").filter({ hasText: "Bea" });
  await expect(bea).toContainText("₱200");
  await bea.getByRole("button", { name: "Got paid" }).click();
  await page.getByLabel("How much? (₱)").fill("250");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Only ₱200 is left.")).toBeVisible();
  await page.getByLabel("How much? (₱)").fill("50");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(bea).toContainText("₱150");

  await page.goto("/transactions");
  // The fee is the only entry.
  await expect(page.locator("main li")).toHaveCount(1);
  await expect(page.locator("main li")).toContainText("Transfer fee");
  await page.goto("/account");
  await expect(cash).toContainText("₱535");
});

test("an entry deleted or edited while it is still saving stays that way", async ({ page }) => {
  await setUp(page);
  await page.route("**/rest/v1/transactions*", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 2500));
    await route.fallback();
  });
  await quickAdd(page).fill("30 kape");
  await quickAdd(page).press("Enter");
  await page.getByRole("link", { name: "Transactions", exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Actions for Kape" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Transaction deleted.")).toBeVisible();
  await page.goto("/dashboard");
  await expect(number(page)).toContainText("100");
  await expect(page.locator("main li").filter({ hasText: "Kape" })).toHaveCount(0);
});

test("an entry that did not get through can be sent again, once", async ({ page }) => {
  await setUp(page);
  // It reaches the database, but the answer is lost.
  await page.route("**/rest/v1/transactions*", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fetch();
    await route.abort();
  }, { times: 1 });
  await quickAdd(page).fill("30 kape");
  await quickAdd(page).press("Enter");
  await expect(page.getByText(/1 entry has not been sent yet/)).toBeVisible();
  await page.getByRole("button", { name: "Send now" }).click();
  await expect(page.getByText(/not (been )?sent yet/i)).toHaveCount(0);
  await quickAdd(page).fill("10 taho");
  await quickAdd(page).press("Enter");
  await expect(number(page)).toContainText("60");
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(number(page)).toContainText("60");
  await expect(page.locator("main li").filter({ hasText: "Kape" })).toHaveCount(1);
});

test("quick add waits for the accounts instead of saving without one", async ({ page }) => {
  await setUp(page);
  let open = () => {};
  const wait = new Promise<void>((resolve) => (open = resolve));
  await page.route("**/rest/v1/accounts*", async (route) => {
    await wait;
    await route.fallback();
  });
  await keepNothing(page);
  await page.reload();
  await quickAdd(page).fill("30 kape");
  await quickAdd(page).press("Enter");
  await expect(page.getByText(/accounts are still loading/)).toBeVisible();
  open();
  await expect(number(page)).toContainText("100");
  await quickAdd(page).press("Enter");
  await expect(number(page)).toContainText("70");
});

test("setup sent twice keeps what was typed last", async ({ page }) => {
  await register(page);
  let posts = 0;
  await page.route("**/rest/v1/accounts*", async (route) => {
    if (route.request().method() !== "POST" || ++posts !== 2) return route.fallback();
    await route.fetch();
    await route.abort();
  });
  await page.getByLabel("It varies").check();
  const today = await page.evaluate(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date()),
  );
  await page.getByLabel(/Until when/).fill(today);
  await page.getByLabel("Cash (₱)", { exact: true }).fill("1000");
  await page.getByLabel("GCash (₱)").fill("50");
  await page.getByRole("button", { name: "Show my number" }).click();
  await expect(page.getByText(/Can't reach Trackr/)).toBeVisible();
  await page.getByLabel("Cash (₱)", { exact: true }).fill("");
  await page.getByLabel("GCash (₱)").fill("500");
  await page.getByRole("button", { name: "Show my number" }).click();
  await expect(number(page)).toContainText("500");
});

test("the payday form stays closed when the saved one can't be loaded", async ({ page }) => {
  await setUp(page);
  await page.route("**/rest/v1/money_settings*", (route) => route.abort());
  await keepNothing(page);
  await page.goto("/settings");
  // It loads, tries again a few times, then gives up.
  const row = page.getByRole("button", { name: /Payday and savings/ });
  await expect(row).toBeDisabled();
  await page.waitForTimeout(3000);
  await expect(row).toBeDisabled();
});

test("a form saved again after a lost answer is saved once, with what it says now", async ({ page }) => {
  await setUp(page);
  await openMore(page, "Goals");
  await page.getByRole("button", { name: /^Add/ }).first().click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Goal title").fill("Baguio");
  await form.getByLabel(/Target amount/).fill("8000");
  await form.locator("[name=deadline]").fill("2099-01-01");
  // The goal reaches the database, but the phone never hears back.
  await page.route("**/rest/v1/goals*", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fetch();
    await route.abort();
  }, { times: 1 });
  await form.locator("[type=submit]").click();
  await expect(form.getByRole("alert")).toBeVisible();
  await form.getByLabel(/Target amount/).fill("9000");
  await form.locator("[type=submit]").click();
  await expect(form).toHaveCount(0);
  await page.reload();
  const goals = page.locator("main").getByRole("heading", { name: "Baguio" });
  await expect(goals).toHaveCount(1);
  await expect(page.locator("main")).toContainText("₱9,000");
});

test("a new name on an old screen does not undo a payment made on another phone", async ({ page, context }) => {
  await setUp(page);
  await page.goto("/bills");
  await page.getByRole("button", { name: "Add bill" }).first().click();
  const form = page.getByRole("dialog");
  await form.locator("[name=title]").fill("Tubig");
  await form.locator("[name=amount]").fill("400");
  await form.locator("[type=submit]").click();
  await expect(form).toHaveCount(0);
  await page.getByRole("button", { name: "Actions for Tubig" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await form.locator("[name=title]").fill("Maynilad");

  const other = await context.newPage();
  await other.goto("/bills");
  await other.getByRole("button", { name: /as paid/ }).click();
  await other.getByRole("dialog").locator("[type=submit]").click();
  await expect(other.getByRole("dialog")).toHaveCount(0);
  const paid = other.locator("main li").filter({ hasText: "Tubig" });
  await expect(paid).not.toContainText("Today");
  const due = await paid.innerText();

  await form.locator("[type=submit]").click();
  await expect(form).toHaveCount(0);
  const row = page.locator("main li").filter({ hasText: "Maynilad" });
  await expect.poll(async () => (await row.innerText()).replace("Maynilad", "Tubig")).toBe(due);
});

test("a bill payment sent again after a lost answer counts once, with the new amount", async ({ page }) => {
  await setUp(page);
  await page.goto("/bills");
  await page.getByRole("button", { name: "Add bill" }).first().click();
  const form = page.getByRole("dialog");
  await form.locator("[name=title]").fill("Tubig");
  await form.locator("[name=amount]").fill("400");
  await form.locator("[type=submit]").click();
  await expect(form).toHaveCount(0);
  await page.route("**/rest/v1/rpc/pay_bill*", async (route) => {
    await route.fetch();
    await route.abort();
  }, { times: 1 });
  await page.getByRole("button", { name: /as paid/ }).click();
  await form.locator("[type=submit]").click();
  await expect(form.getByRole("alert")).toBeVisible();
  await form.locator("[name=amount]").fill("350");
  await form.locator("[type=submit]").click();
  await expect(form).toHaveCount(0);
  await page.goto("/transactions");
  await expect(page.locator("main li").filter({ hasText: "Tubig" })).toHaveCount(1);
  await expect(page.locator("main li").filter({ hasText: "Tubig" })).toContainText("₱350");
  await page.goto("/account");
  await expect(page.locator("main li").filter({ hasText: "Cash" })).toContainText("₱650");
});
