import type { Page } from "@playwright/test";
import { expect, test } from "./test";

const WIDTHS = [320, 360, 390, 430, 768, 899, 900, 1024, 1280, 1440, 1920];

const SIZES = [
  ...WIDTHS.map((width) => [width, 844, "16px"] as const),
  [844, 390, "16px"] as const,
  [390, 844, "32px"] as const,
];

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
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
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
      await page.getByRole("button", { name: "Ibalik" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before);
      await expect(row).toHaveCount(0);
      await expect(input).toBeFocused();
    });

    test("a double tap saves once, and undo takes back only the last one", async ({ page }) => {
      await page.goto("/demo");
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
      await expect(input).toBeVisible();
      await expect(page.locator("main strong").first()).toBeVisible();
      const before = await bigNumber(page);
      const save = page.getByRole("button", { name: "Ilista" });
      await input.fill("50 turon");
      await save.dblclick();
      await expect.poll(() => bigNumber(page)).toBe(before - 50);
      await expect(page.getByRole("alert").filter({ hasText: "presyo" })).toHaveCount(0);
      await input.fill("30 taho");
      await input.press("Enter");
      await expect.poll(() => bigNumber(page)).toBe(before - 80);
      await page.getByRole("button", { name: "Ibalik" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before - 50);
    });

    test("saves to the account that was picked", async ({ page }) => {
      await page.goto("/demo/transactions");
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
      await input.fill("50 turon gcash");
      await page.getByLabel("Account", { exact: true }).selectOption({ label: "Cash" });
      await input.press("Enter");
      const row = page.locator("main li").filter({ hasText: "Turon" });
      await expect(row).toContainText("Cash");
      await expect(row).not.toContainText("GCash");
      await page.getByLabel("Sitwasyon").selectOption("ingat");
      await expect(page.getByRole("button", { name: "Ibalik" })).toHaveCount(0);
      await expect(row).toHaveCount(0);
    });

    test("one tap turns spending into income", async ({ page }) => {
      await page.goto("/demo");
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
      await input.fill("500 benta");
      await page.getByRole("button", { name: /^Gastos/ }).click();
      await expect(page.getByRole("button", { name: /^Pasok/ })).toBeVisible();
      await expect(page.locator("main strong").first()).toBeVisible();
      const before = await bigNumber(page);
      await input.press("Enter");
      await expect(page.locator("main").getByText("+₱500")).toBeVisible();
      await expect.poll(() => bigNumber(page)).toBeGreaterThan(before);
    });

    test("a line with no price says what to fix and keeps the text", async ({ page }) => {
      await page.goto("/demo");
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
      await input.fill("milktea");
      await input.press("Enter");
      await expect(page.getByRole("alert").filter({ hasText: "presyo" })).toBeVisible();
      await expect(input).toHaveValue("milktea");
    });

    test("every situation has words, and short money shows 0", async ({ page }) => {
      await page.goto("/demo");
      const mood = page.getByLabel("Sitwasyon");
      await expect(page.getByText("aabot ka hanggang sahod")).toBeVisible();
      await mood.selectOption("peligro");
      await expect(page.getByText(/mauubos ang pera mo/)).toBeVisible();
      await mood.selectOption("kulang");
      await expect.poll(() => bigNumber(page)).toBe(0);
      await expect(page.getByText(/^Kulang ng ₱/).first()).toBeVisible();
    });

    test("keyboard focus is never behind the quick add", async ({ page }) => {
      await page.goto("/demo");
      await page.getByLabel("Sitwasyon").focus();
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
      await page.getByLabel("Hanapin").fill("sapatos");
      await expect(page.locator("main").getByText("Sapatos")).toHaveCount(1);
      await page.getByLabel("Hanapin").fill("zzz");
      await expect(page.getByText("Walang tumugma", { exact: false })).toBeVisible();
      // A new entry must not stay hidden behind an old search.
      await page.getByLabel("Magdagdag ng gastos o pasok").fill("50 turon");
      await page.keyboard.press("Enter");
      await expect(page.locator("main li").getByText("Turon")).toBeVisible();
    });

    test("fits every width", async ({ page }, info) => {
      test.skip(!info.project.name.endsWith("light"), "Sizes are the same in the dark.");
      for (const path of ["", "/transactions", "/bills", "/utang", "/account", "/goals", "/more"].map((p) => `/demo${p}`)) {
        await page.goto(path);
        const input = page.getByLabel("Magdagdag ng gastos o pasok");
        await input.fill("1,234,567.89 napakahabangpangalanngbinilikonanaman gcash");
        for (const [width, height, text] of SIZES) {
          await page.setViewportSize({ width, height });
          await page.evaluate((px) => {
            document.documentElement.style.fontSize = px;
          }, text);
          const problems = await page.evaluate(() => {
            const found: string[] = [];
            const bar = document.querySelector("input[name=quick-add]")!.closest("form")!.getBoundingClientRect();
            if (bar.top < 0 || bar.bottom > window.innerHeight) found.push("quick add is off screen");
            const wide = document.documentElement.scrollWidth - window.innerWidth;
            if (wide > 0) found.push(`page is ${wide}px too wide`);
            for (const el of document.querySelectorAll<HTMLElement>("body *")) {
              const box = el.getBoundingClientRect();
              if (box.width === 0 || el.closest(".sr-only, svg, nextjs-portal")) continue;
              const name = `${el.tagName} ${el.textContent?.trim().slice(0, 30)}`;
              if (box.right > window.innerWidth + 1 || box.left < -1) found.push(`off screen: ${name}`);
              if (el.matches("a, button, input, select, summary") && (box.width < 24 || box.height < 24)) {
                found.push(`too small: ${name}`);
              }
              if (el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline" && !el.matches("input, select")) {
                found.push(`cut off: ${name}`);
              }
            }
            return found;
          });
          expect(problems, `${path} at ${width}x${height}, text ${text}`).toEqual([]);
        }
      }
    });

    test("kaya ba answers, and one tap turns it into spending or a goal", async ({ page }) => {
      await page.goto("/demo");
      const price = page.getByLabel(/Ano ang gusto mong bilhin/);
      const answer = page.getByRole("status").filter({ hasText: /aya/ });
      await price.fill("50 ice cream");
      await expect(answer).toHaveText(/^Kaya\. May ₱[\d,.]+ ka pa para sa ngayon\.$/);
      await price.fill("1500 sapatos");
      await expect(answer).toHaveText(/^Kaya, pero .*₱[\d,.]+ a day ka na lang hanggang sahod\.$/);
      await price.fill("90000 laptop");
      await expect(answer).toHaveText(/^Di pa kaya\. Kulang ng ₱[\d,.]+\.$/);
      await page.getByRole("button", { name: "Gawing goal" }).click();
      const form = page.getByRole("dialog");
      await expect(form.getByLabel("Goal title")).toHaveValue("Laptop");
      await expect(form.getByLabel(/Target amount/)).toHaveValue("90,000");
      await form.getByRole("button", { name: "Add" }).click();
      await expect(form).toHaveCount(0);
      const before = await bigNumber(page);
      await price.fill("50 ice cream");
      await page.getByRole("button", { name: "Binili ko na" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before - 50);
      await page.getByRole("button", { name: "Ibalik" }).click();
      await expect.poll(() => bigNumber(page)).toBe(before);
    });

    test("an entry can be edited and deleted", async ({ page }) => {
      await page.goto("/demo/transactions");
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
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
