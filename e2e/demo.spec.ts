import type { Page } from "@playwright/test";
import { expect, test } from "./test";

const bigNumber = async (page: Page) =>
  Number((await page.locator("main strong").first().innerText()).replace(/[^\d]/g, ""));

test.describe("demo", () => {
    // Demo mode has no backend, not even our own.
    const calls: string[] = [];
    test.beforeEach(({ page }) => {
      calls.length = 0;
      page.on("request", (r) => {
        if (r.method() !== "GET" || r.url().includes("/api/")) calls.push(r.url());
      });
    });
    test.afterEach(() => expect(calls).toEqual([]));

    test("adding a coffee lowers the number, undo puts it back", async ({ page }) => {
      await page.goto("/demo");
      const input = page.getByLabel("Quick add");
      await expect(input).toBeVisible();
      await expect(page.locator("main strong").first()).toBeVisible();
      const before = await bigNumber(page);
      const row = page.locator("main li:visible").getByText("Turon");
      await expect(row).toHaveCount(0);
      await input.fill("100 turon gcash");
      await input.press("Enter");
      await expect(input).toHaveValue("");
      await expect(row).toHaveCount(1);
      await expect.poll(() => bigNumber(page)).toBe(before - 100);
      await page.getByRole("button", { name: "Undo" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before);
      await expect(row).toHaveCount(0);
      await expect(input).toBeFocused();
    });

    test("a double tap saves once, and undo takes back only the last one", async ({ page }) => {
      await page.goto("/demo");
      const input = page.getByLabel("Quick add");
      await expect(input).toBeVisible();
      await expect(page.locator("main strong").first()).toBeVisible();
      const before = await bigNumber(page);
      const save = page.getByRole("button", { name: "Add", exact: true });
      await input.fill("50 turon");
      await save.dblclick();
      await expect.poll(() => bigNumber(page)).toBe(before - 50);
      await expect(page.getByRole("alert").filter({ hasText: "price" })).toHaveCount(0);
      await input.fill("30 taho");
      await input.press("Enter");
      await expect.poll(() => bigNumber(page)).toBe(before - 80);
      await page.getByRole("button", { name: "Undo" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before - 50);
    });

    test("saves to the account that was picked", async ({ page }) => {
      await page.goto("/demo/transactions");
      const input = page.getByLabel("Quick add");
      await input.fill("50 turon gcash");
      await page.getByLabel("Account", { exact: true }).selectOption({ label: "Cash" });
      await input.press("Enter");
      const row = page.locator("main li").filter({ hasText: "Turon" });
      await expect(row).toContainText("Cash");
      await expect(row).not.toContainText("GCash");
      await page.getByLabel("Situation").selectOption("ingat");
      await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
      await expect(row).toHaveCount(0);
    });

    test("one tap turns spending into income", async ({ page }) => {
      await page.goto("/demo");
      const input = page.getByLabel("Quick add");
      await input.fill("500 benta");
      await page.getByRole("button", { name: /^Expense/ }).click();
      await expect(page.getByRole("button", { name: /^Income/ })).toBeVisible();
      await expect(page.locator("main strong").first()).toBeVisible();
      const before = await bigNumber(page);
      await input.press("Enter");
      await expect(page.locator("main").getByText("+₱500")).toBeVisible();
      await expect.poll(() => bigNumber(page)).toBeGreaterThan(before);
    });

    test("a line with no price says what to fix and keeps the text", async ({ page }) => {
      await page.goto("/demo");
      const input = page.getByLabel("Quick add");
      await input.fill("milktea");
      await input.press("Enter");
      await expect(page.getByRole("alert").filter({ hasText: "price" })).toBeVisible();
      await expect(input).toHaveValue("milktea");
    });

    test("every situation has words, and short money shows 0", async ({ page }) => {
      await page.goto("/demo");
      const mood = page.getByLabel("Situation");
      await expect(page.getByText("your money lasts until payday")).toBeVisible();
      await mood.selectOption("peligro");
      await expect(page.getByText(/your money runs out/)).toBeVisible();
      await mood.selectOption("kulang");
      await expect.poll(() => bigNumber(page)).toBe(0);
      await expect(page.getByText(/^You are ₱.* short/).first()).toBeVisible();
    });

    test("keyboard focus is never behind the quick add", async ({ page }) => {
      await page.goto("/demo");
      await page.getByLabel("Situation").focus();
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press("Tab");
        const covered = await page.evaluate(() => {
          const el = document.activeElement!;
          const bar = document.querySelector("input[name=quick-add]")!.closest("form")!.parentElement!.parentElement!;
          if (!el.closest("main") || bar.contains(el)) return false;
          return el.getBoundingClientRect().bottom > bar.getBoundingClientRect().top;
        });
        expect(covered, await page.evaluate(() => document.activeElement?.textContent)).toBe(false);
      }
    });

    test("the list can be searched", async ({ page }) => {
      await page.goto("/demo/transactions");
      await page.getByLabel("Search transactions").fill("shoes");
      await expect(page.locator("main").getByText("Shoes", { exact: true })).toHaveCount(1);
      await page.getByLabel("Search transactions").fill("zzz");
      await expect(page.getByText("Nothing matches", { exact: false })).toBeVisible();
      // A new entry must not stay hidden behind an old search.
      await page.getByLabel("Quick add").fill("50 turon");
      await page.keyboard.press("Enter");
      await expect(page.locator("main li").getByText("Turon")).toBeVisible();
    });

    test("kaya ba answers, and one tap turns it into spending or a goal", async ({ page }) => {
      await page.goto("/demo");
      const price = page.getByLabel(/What do you want to buy/);
      const answer = page.getByRole("status").filter({ hasText: /^(Yes|Not yet)/ });
      await price.fill("50 ice cream");
      await expect(answer).toHaveText(/^Yes\. You still have ₱[\d,.]+ for today\.$/);
      await price.fill("1500 sapatos");
      await expect(answer).toHaveText(/^Yes, but .*₱[\d,.]+ a day until payday\.$/);
      await price.fill("90000 laptop");
      await expect(answer).toHaveText(/^Not yet\. You are ₱[\d,.]+ short\.$/);
      await page.getByRole("button", { name: "Make it a goal" }).click();
      const form = page.getByRole("dialog");
      await expect(form.getByLabel("Goal title")).toHaveValue("Laptop");
      await expect(form.getByLabel(/Target amount/)).toHaveValue("90,000");
      await form.getByRole("button", { name: "Add" }).click();
      await expect(form).toHaveCount(0);
      const before = await bigNumber(page);
      await price.fill("50 ice cream");
      await page.getByRole("button", { name: "I bought it" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before - 50);
      await page.getByRole("button", { name: "Undo" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before);
    });

    test("an entry can be edited and deleted", async ({ page }) => {
      await page.goto("/demo/transactions");
      const input = page.getByLabel("Quick add");
      await input.fill("50 turon");
      await input.press("Enter");
      const row = page.locator("main li").filter({ hasText: "Turon" });
      await row.getByRole("button", { name: "Actions for Turon" }).click();
      await page.getByRole("menuitem", { name: "Edit" }).click();
      await page.getByRole("dialog").getByLabel("Amount (₱)").fill("65");
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(row).toContainText("₱65");
      await row.getByRole("button", { name: "Actions for Turon" }).click();
      await page.getByRole("menuitem", { name: "Delete" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
      await expect(row).toHaveCount(0);
    });
});

test("the demo never talks to the database, even with an old login saved", async ({ page }) => {
  await page.addInitScript(() => {
    const session = { access_token: "a.b.c", refresh_token: "x", expires_at: 1, token_type: "bearer", user: { id: "1" } };
    localStorage.setItem("sb-127-auth-token", JSON.stringify(session));
  });
  const calls: string[] = [];
  page.on("request", (r) => r.url().includes(":54321") && calls.push(r.url()));
  await page.goto("/demo");
  await expect(page.locator("main strong").first()).toBeVisible();
  await page.waitForTimeout(1000);
  expect(calls).toEqual([]);
});
