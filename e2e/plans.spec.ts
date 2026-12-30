import { readFile } from "node:fs/promises";
import { expect, test } from "./test";

test("a bill is paid from the home screen, and deleting the payment brings it back", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Bayad na ang Meralco?" }).click();
  await page.getByLabel("Halaga (₱)").fill("1900");
  await page.getByRole("dialog").getByRole("button", { name: "Bayad na" }).click();
  await expect(page.getByText("Bayad na ang Meralco.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bayad na ang Meralco?" })).toHaveCount(0);
  const paid = page.locator("main li").filter({ hasText: "Meralco" });
  await expect(paid).toContainText("₱1,900");
  await page.getByRole("link", { name: "Listahan", exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Actions for Meralco" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("link", { name: "Ngayon" }).filter({ visible: true }).click();
  await expect(page.getByRole("button", { name: "Bayad na ang Meralco?" })).toBeVisible();
});

test("bills can be put in the phone's calendar", async ({ page }) => {
  await page.goto("/demo/bills");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Ilagay sa calendar" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("trackr-bills.ics");
  const text = await readFile(await file.path(), "utf8");
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(text).toContain("SUMMARY:Meralco");
});

test("singilin writes a message in three moods, and it can be edited and copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/demo/utang");
  await page.getByRole("button", { name: "Singilin" }).click();
  const message = page.getByLabel("Ang mensahe");
  await expect(message).toHaveValue(/Hi Bea.*natitirang ₱300/);
  await page.getByLabel("Uy, birthday mo pala").check();
  await expect(message).toHaveValue(/birthday mo pala/);
  await message.fill("Hi Bea!");
  await page.getByRole("button", { name: "Kopyahin" }).click();
  await expect(page.getByText("Nakopya.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Hi Bea!");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a typed transfer opens the transfer form instead of counting as spending", async ({ page }) => {
  await page.goto("/demo/transactions");
  await page.getByLabel("Magdagdag ng gastos o pasok").fill("500 gcash to cash");
  await page.getByRole("button", { name: "Lipat pera" }).click();
  await expect(page.getByLabel("Magkano? (₱)")).toHaveValue("500");
  await page.getByLabel("Galing sa").selectOption({ label: "GCash" });
  await page.getByLabel("Papunta sa").selectOption({ label: "Cash" });
  await page.getByRole("button", { name: "Ilipat" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Magdagdag ng gastos o pasok")).toHaveValue("");
  await page.goto("/demo/transactions");
});

test("a weekly bill turned monthly follows the date on the screen", async ({ page }) => {
  await page.clock.setFixedTime("2026-12-30T04:00:00Z");
  await page.goto("/demo/bills");
  await page.getByRole("button", { name: "Dagdag bill" }).click();
  const form = page.getByRole("dialog");
  await form.locator("[name=title]").fill("Labada");
  await form.locator("[name=amount]").fill("150");
  await form.locator("[name=dueDate]").fill("2026-12-30");
  const repeat = form.locator("[name=repeat]");
  await repeat.selectOption("weekly");
  await form.locator("[type=submit]").click();
  const row = page.locator("main li").filter({ hasText: "Labada" });
  const pay = async () => {
    await row.getByRole("button", { name: /Bayad na/ }).click();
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
