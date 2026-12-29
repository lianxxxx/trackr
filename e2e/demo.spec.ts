import type { Page } from "@playwright/test";
import { expect, test } from "./test";

const LOOKS = ["kalendaryo", "byahe", "kwaderno"];
const WIDTHS = [320, 360, 390, 430, 768, 899, 900, 1024, 1280, 1440, 1920];

const bigNumber = async (page: Page) =>
  Number((await page.locator("main strong").first().innerText()).replace(/[^\d]/g, ""));

for (const look of LOOKS) {
  test.describe(look, () => {
    test("adding a coffee lowers the number, undo puts it back", async ({ page }) => {
      await page.goto(`/demo/${look}`);
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
      await expect(input).toBeVisible();
      const before = await bigNumber(page);
      await input.fill("100 kape gcash");
      await input.press("Enter");
      await expect(input).toHaveValue("");
      await expect(page.locator("main").getByText("Kape", { exact: false }).first()).toBeVisible();
      expect(await bigNumber(page)).toBe(before - 100);
      await page.getByRole("button", { name: "Ibalik" }).click();
      expect(await bigNumber(page)).toBe(before);
      await expect(input).toBeFocused();
    });

    test("one tap turns spending into income", async ({ page }) => {
      await page.goto(`/demo/${look}`);
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
      await input.fill("500 benta");
      await page.getByRole("button", { name: /^Gastos/ }).click();
      await expect(page.getByRole("button", { name: /^Pasok/ })).toBeVisible();
      const before = await bigNumber(page);
      await input.press("Enter");
      await expect(page.locator("main").getByText("+₱500")).toBeVisible();
      expect(await bigNumber(page)).toBeGreaterThan(before);
    });

    test("a line with no price says what to fix and keeps the text", async ({ page }) => {
      await page.goto(`/demo/${look}`);
      const input = page.getByLabel("Magdagdag ng gastos o pasok");
      await input.fill("milktea");
      await input.press("Enter");
      await expect(page.getByRole("alert").filter({ hasText: "presyo" })).toBeVisible();
      await expect(input).toHaveValue("milktea");
    });

    test("every situation has words, and short money shows 0", async ({ page }) => {
      await page.goto(`/demo/${look}`);
      const mood = page.getByLabel("Sitwasyon");
      await expect(page.getByText("aabot ka hanggang sahod")).toBeVisible();
      await mood.selectOption("peligro");
      await expect(page.getByText(/ubos ka sa/)).toBeVisible();
      await mood.selectOption("kulang");
      expect(await bigNumber(page)).toBe(0);
      await expect(page.getByText(/^Kulang ng ₱/)).toBeVisible();
    });

    test("the list can be searched", async ({ page }) => {
      await page.goto(`/demo/${look}/listahan`);
      await page.getByLabel("Hanapin").fill("sapatos");
      await expect(page.locator("main").getByText("Sapatos")).toHaveCount(1);
      await page.getByLabel("Hanapin").fill("zzz");
      await expect(page.getByText("Walang tumugma", { exact: false })).toBeVisible();
    });

    test("fits every width", async ({ page }, info) => {
      test.skip(!info.project.name.endsWith("light"), "Sizes are the same in the dark.");
      for (const path of [`/demo/${look}`, `/demo/${look}/listahan`]) {
        await page.goto(path);
        const input = page.getByLabel("Magdagdag ng gastos o pasok");
        await input.fill("1,234,567.89 napakahabangpangalanngbinilikonanaman gcash");
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 844 });
          const problems = await page.evaluate(() => {
            const found: string[] = [];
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
          expect(problems, `${path} at ${width}px`).toEqual([]);
        }
      }
    });
  });
}
