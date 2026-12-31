import type { Page } from "@playwright/test";
import { number, quickAdd, setUp } from "./setup";
import { expect, test } from "./test";

const pick = (page: Page, name: "English" | "Filipino") =>
  page.getByRole("button", { name, exact: true }).filter({ visible: true }).first().click();

test("the demo switches to Filipino and stays there after a refresh", async ({ page }) => {
  await page.goto("/demo/more");
  await expect(page.getByRole("heading", { level: 1, name: "More" })).toBeVisible();
  await pick(page, "Filipino");
  await expect(page.getByRole("heading", { level: 1, name: "Iba pa" })).toBeVisible();

  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Pwede pa ngayon" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kaya ba?" })).toBeVisible();
  const before = await number(page).textContent();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Pwede pa ngayon" })).toBeVisible();
  expect(await number(page).textContent()).toBe(before);

  await page.goto("/demo/more");
  await pick(page, "English");
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Safe to spend today" })).toBeVisible();
  expect(await number(page).textContent()).toBe(before);
});

test("forms, messages and errors are in Filipino", async ({ page }) => {
  await page.goto("/login");
  await pick(page, "Filipino");
  await pick(page, "English");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText("Email is required.")).toBeVisible();
  // An English message must not stay on a Filipino form.
  await pick(page, "Filipino");
  await expect(page.getByText("Email is required.")).toHaveCount(0);
  await page.getByRole("button", { name: "Mag-log in" }).click();
  await expect(page.getByText("Ilagay ang email mo.")).toBeVisible();
  await expect(page.getByText("Ilagay ang password mo.")).toBeVisible();

  await page.goto("/demo/goals");
  await page.getByRole("button", { name: /Magdagdag/ }).click();
  const form = page.getByRole("dialog");
  await form.getByRole("button", { name: "Idagdag" }).click();
  await expect(form.getByText("Lagyan ng pangalan ang goal.")).toBeVisible();
  await form.getByLabel("Pangalan ng goal").fill("Baguio");
  await form.getByLabel("Target na ipon (₱)").fill("5000");
  await form.getByLabel("Target date").fill("2030-01-01");
  await form.getByRole("button", { name: "Idagdag" }).click();
  await expect(page.getByText("Nadagdag na ang goal.")).toBeVisible();

  await quickAdd(page).fill("65 kape");
  await quickAdd(page).press("Enter");
  await expect(page.getByText(/^Nalista na: Kape/i).first()).toBeAttached();
});

test("the switch in Settings changes the whole app and keeps the money the same", async ({ page }) => {
  await setUp(page);
  const before = await number(page).textContent();
  await page.goto("/settings");
  await page.getByRole("main").getByRole("button", { name: "Filipino" }).click();
  await expect(page.getByText("Palitan ang password")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Pwede pa ngayon" })).toBeVisible();
  expect(await number(page).textContent()).toBe(before);
  // The words are for the screen only. What is saved stays the same.
  await page.goto("/account");
  await expect(page.getByRole("main").getByText("Cash", { exact: true }).first()).toBeVisible();
});

test("the landing page stays in English", async ({ page }) => {
  await page.goto("/login");
  await pick(page, "Filipino");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("[lang=fil]")).toHaveCount(0);
});
