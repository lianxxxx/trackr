import { expect, test } from "./test";

test("landing page opens in the chosen theme with no errors", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const dark = info.project.name.endsWith("dark");
  await expect(page.locator("html")).toHaveClass(dark ? /dark/ : /light/);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, "sideways scroll in px").toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("a logged-out visitor is sent to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Email")).toBeVisible();
});
