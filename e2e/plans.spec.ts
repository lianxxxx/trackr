import { readFile } from "node:fs/promises";
import { expect, test } from "./test";

test("a bill is paid from the home screen, and deleting the payment brings it back", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Mark Meralco as paid?" }).click();
  await page.getByLabel("Amount (₱)").fill("1900");
  await page.getByRole("dialog").getByRole("button", { name: "Mark paid" }).click();
  await expect(page.getByText("Meralco is paid.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark Meralco as paid?" })).toHaveCount(0);
  const paid = page.locator("main li").filter({ hasText: "Meralco" });
  await expect(paid).toContainText("₱1,900");
  await page.getByRole("link", { name: "Transactions", exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Actions for Meralco" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("link", { name: "Dashboard" }).filter({ visible: true }).click();
  await expect(page.getByRole("button", { name: "Mark Meralco as paid?" })).toBeVisible();
});

test("bills can be put in the phone's calendar", async ({ page }) => {
  await page.goto("/demo/bills");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Add to calendar" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("trackr-bills.ics");
  const text = await readFile(await file.path(), "utf8");
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(text).toContain("SUMMARY:Meralco");
});

test("singilin writes a message in three moods, and it can be edited and copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/demo/utang");
  await page.getByRole("button", { name: "Remind" }).click();
  const message = page.getByLabel("Message");
  await expect(message).toHaveValue(/Hi Bea.*remaining ₱300/);
  await page.getByLabel("Oh, it's your birthday").check();
  await expect(message).toHaveValue(/happy birthday/);
  await message.fill("Hi Bea!");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByText("Copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Hi Bea!");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a typed transfer opens the transfer form instead of counting as spending", async ({ page }) => {
  await page.goto("/demo/transactions");
  await page.getByLabel("Quick add").fill("500 gcash to cash");
  await page.getByRole("button", { name: "Transfer" }).click();
  await expect(page.getByLabel("How much? (₱)")).toHaveValue("500");
  await page.getByLabel("From", { exact: true }).selectOption({ label: "GCash" });
  await page.getByLabel("To", { exact: true }).selectOption({ label: "Cash" });
  await page.getByRole("button", { name: "Move money" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Quick add")).toHaveValue("");
  await page.goto("/demo/transactions");
});

test("a weekly bill turned monthly follows the date on the screen", async ({ page }) => {
  await page.clock.setFixedTime("2026-12-30T04:00:00Z");
  await page.goto("/demo/bills");
  await page.getByRole("button", { name: "Add bill" }).click();
  const form = page.getByRole("dialog");
  await form.locator("[name=title]").fill("Labada");
  await form.locator("[name=amount]").fill("150");
  await form.locator("[name=dueDate]").fill("2026-12-30");
  const repeat = form.locator("[name=repeat]");
  await repeat.selectOption("weekly");
  await form.locator("[type=submit]").click();
  const row = page.locator("main li").filter({ hasText: "Labada" });
  const pay = async () => {
    await row.getByRole("button", { name: /as paid/ }).click();
    await form.locator("[type=submit]").click();
    await expect(form).toHaveCount(0);
  };
  await pay();
  await expect(row).toContainText("Jan 6");
  await row.getByRole("button", { name: /Actions/ }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await repeat.selectOption("monthly");
  await form.locator("[type=submit]").click();
  await expect(form).toHaveCount(0);
  await pay();
  await expect(row).toContainText("Feb 6");
});

test("the month becomes a receipt, with amounts only when asked", async ({ page }) => {
  await page.goto("/demo/insights");
  await page.getByRole("button", { name: "Make a receipt" }).click();
  const receipt = page.getByRole("img", { name: /receipt/i });
  await expect(receipt).toHaveAttribute("aria-label", /Food, \d+ times: \d+%/);
  await expect(receipt).not.toHaveAttribute("aria-label", /₱/);
  const size = () => receipt.evaluate((c: HTMLCanvasElement) => c.height);
  await expect.poll(size).toBeGreaterThan(1000);
  await page.getByLabel(/Show amounts/).check();
  await expect(receipt).toHaveAttribute("aria-label", /Total: ₱/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^trackr-resibo-\d{4}-\d{2}\.png$/);
  if (process.env.SHOTS) await file.saveAs(`${process.env.SHOTS}/resibo.png`);
  // Hidden again the next time.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Make a receipt" }).click();
  await expect(page.getByLabel(/Show amounts/)).not.toBeChecked();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/resibo-${test.info().project.name}.png` });
});
