import type { Page } from "@playwright/test";
import { keepNothing, number, openMore, quickAdd, setUp } from "./setup";
import { expect, test } from "./test";

const entry = (page: Page, name: string) => page.locator("main li").filter({ hasText: name });

async function type(page: Page, line: string) {
  await quickAdd(page).fill(line);
  await quickAdd(page).press("Enter");
}

const FIVE = ["10 kape", "5 taho", "20 jeep", "15 load", "10 turon"];

test("five entries made offline arrive once each, also when the connection drops in the middle", async ({ page, context }) => {
  await setUp(page);
  await context.setOffline(true);
  for (const line of FIVE) await type(page, line);
  await expect(page.getByText(/5 entries have not been sent yet/)).toBeVisible();
  await expect(number(page)).toContainText("40");

  // The third one arrives but its answer is lost, then two tries get nowhere.
  let posts = 0;
  await page.route("**/rest/v1/transactions*", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    posts += 1;
    if (posts === 3) await route.fetch();
    if (posts >= 3 && posts <= 5) return route.abort();
    return route.fallback();
  });
  await context.setOffline(false);
  await expect(page.getByText(/3 entries have not been sent yet/)).toBeVisible();
  const send = page.getByRole("button", { name: "Send now" });
  await expect(async () => {
    if (await send.isVisible()) await send.click({ timeout: 1000 });
    await expect(page.getByText(/not (been )?sent yet/i)).toHaveCount(0, { timeout: 1500 });
  }).toPass();
  expect(posts).toBeGreaterThan(5);

  // What the database has, seen from a device with nothing kept on it.
  await keepNothing(page);
  await page.goto("/transactions");
  for (const name of ["Kape", "Taho", "Jeep", "Load", "Turon"]) {
    await expect(entry(page, name)).toHaveCount(1);
  }
  await openMore(page, "Accounts");
  await expect(entry(page, "Cash")).toContainText("₱940");
});

test("an unsent entry survives closing the app, and its undo works without signal", async ({ page, context }) => {
  await setUp(page);
  await page.route("**/rest/v1/transactions*", (route) =>
    route.request().method() === "GET" ? route.fallback() : route.abort(),
  );
  await type(page, "30 kape");
  await expect(entry(page, "Kape")).toContainText("Not sent yet");
  await page.reload();
  await expect(number(page)).toContainText("70");
  await expect(entry(page, "Kape")).toContainText("Not sent yet");
  await type(page, "20 taho");
  await expect(number(page)).toContainText("50");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(number(page)).toContainText("70");

  // The same person in a second tab sends it. The first one must not send it again.
  const other = await context.newPage();
  await other.goto("/transactions");
  await expect(entry(other, "Kape")).toHaveCount(1);
  await expect(other.getByText(/not (been )?sent yet/i)).toHaveCount(0);
  await page.unroute("**/rest/v1/transactions*");
  await page.getByRole("button", { name: "Send now" }).click();
  await expect(page.getByText(/not (been )?sent yet/i)).toHaveCount(0);
  await expect(number(page)).toContainText("70");
  await expect(entry(page, "Kape")).toHaveCount(1);
  await expect(entry(page, "Taho")).toHaveCount(0);
});

test("logging out clears the money data, also without signal", async ({ page, context }) => {
  await setUp(page);
  await context.setOffline(true);
  await type(page, "30 kape");
  await expect(page.getByText(/1 entry has not been sent yet/)).toBeVisible();
  const kept = () =>
    page.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          const request = indexedDB.open("trackr");
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const tx = request.result.transaction(["data", "outbox"]);
            const counts = [tx.objectStore("data").count(), tx.objectStore("outbox").count()];
            tx.oncomplete = () => {
              request.result.close();
              resolve(counts[0].result + counts[1].result);
            };
          };
        }),
    );
  await expect.poll(kept).toBe(2);
  // Settings may not be loaded yet, and laptops have the button in the sidebar.
  const button = page.getByRole("button", { name: "Log out" }).filter({ visible: true });
  if (!(await button.count())) {
    await context.setOffline(false);
    await page.route("**/rest/v1/transactions*", (route) =>
      route.request().method() === "POST" ? route.abort() : route.fallback(),
    );
    await openMore(page, "Settings");
    await expect(button).toBeVisible();
    await context.setOffline(true);
  }
  await button.click();
  await expect(page.getByRole("dialog").getByText(/1 entry has not been sent yet/)).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Log out" }).click();
  await expect.poll(kept).toBe(0);
  await context.setOffline(false);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login/);
  expect(await kept()).toBe(0);
});

test("an entry typed while another is still sending is safe too", async ({ page }) => {
  await setUp(page);
  // Nothing answers, like on one bar of signal.
  await page.route("**/rest/v1/transactions*", (route) => (route.request().method() === "POST" ? undefined : route.fallback()));
  await type(page, "30 kape");
  await type(page, "20 taho");
  await expect(number(page)).toContainText("50");
  await page.waitForTimeout(500);
  const again = await page.context().newPage();
  await page.close();
  await again.goto("/transactions");
  for (const name of ["Kape", "Taho"]) await expect(entry(again, name)).toHaveCount(1);
});

test("logging out in one tab warns about the other one, and logs it out too", async ({ page, context }) => {
  await setUp(page);
  const other = await context.newPage();
  await other.goto("/settings");
  const button = other.locator("main").getByRole("button", { name: "Log out" });
  await expect(button).toBeVisible();
  await context.setOffline(true);
  // An old login, which can't be renewed without signal.
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith("-auth-token"))!;
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), expires_at: 1000 }));
  });
  await type(page, "30 kape");
  await expect(page.getByText(/1 entry has not been sent yet/)).toBeVisible();
  await button.click();
  await expect(other.getByText(/1 entry has not been sent yet/)).toBeVisible();
  await other.getByRole("dialog").getByRole("button", { name: "Log out" }).click();
  await expect(number(page)).toHaveCount(0, { timeout: 3000 });
});

test("a login that is being renewed does not come back after logging out", async ({ page }) => {
  await setUp(page);
  const login = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith("-auth-token")).length);
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  let asked = false;
  await page.route("**/auth/v1/token*", async (route) => {
    asked = true;
    await held;
    await route.fallback();
  });
  await openMore(page, "Settings");
  const button = page.locator("main").getByRole("button", { name: "Log out" });
  await expect(button).toBeVisible();
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith("-auth-token"))!;
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), expires_at: 1000 }));
    // Coming back to the app makes it renew the login.
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => asked).toBe(true);
  await button.click();
  await page.getByRole("dialog").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/login/);
  const renewed = page.waitForResponse("**/auth/v1/token*");
  answer();
  await renewed;
  await page.waitForTimeout(500);
  expect(await login()).toBe(0);
  await expect(page).toHaveURL(/login/);
});

test("someone else logging out here does not delete your unsent entries", async ({ page }) => {
  await setUp(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const request = indexedDB.open("trackr");
        request.onsuccess = () => {
          const tx = request.result.transaction("outbox", "readwrite");
          tx.objectStore("outbox").put({ id: "theirs", userId: "someone-else", entry: {} });
          tx.oncomplete = () => (request.result.close(), resolve());
        };
      }),
  );
  await openMore(page, "Settings");
  await page.locator("main").getByRole("button", { name: "Log out" }).click();
  await expect(page.getByText(/cleared from this device/)).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/login/);
  const left = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const request = indexedDB.open("trackr");
        request.onsuccess = () => {
          const all = request.result.transaction("outbox").objectStore("outbox").getAllKeys();
          all.onsuccess = () => (request.result.close(), resolve(all.result));
        };
      }),
  );
  expect(left).toEqual(["theirs"]);
});

test("a storage that never answers does not stop the app, and it says what it can't keep", async ({ page }) => {
  await setUp(page);
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => ({}) as IDBOpenDBRequest;
  });
  await page.reload();
  await expect(number(page)).toContainText("100");
  await page.route("**/rest/v1/transactions*", (route) => (route.request().method() === "POST" ? route.abort() : route.fallback()));
  await type(page, "30 kape");
  await expect(page.getByText(/don't close Trackr yet/)).toBeVisible();
});

test("a refused entry does not stop other pages from loading", async ({ page }) => {
  await setUp(page);
  await keepNothing(page);
  await page.route("**/rest/v1/bills*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.fallback();
  });
  await page.route("**/rest/v1/transactions*", (route) =>
    route.request().method() === "POST" ? route.fulfill({ status: 400, json: { code: "23514", message: "no" } }) : route.fallback(),
  );
  await page.goto("/bills");
  await type(page, "30 kape");
  await expect(page.getByText(/No bills yet/)).toBeVisible({ timeout: 10_000 });
});

test("says when the numbers are old, also when the phone thinks it has signal", async ({ page }) => {
  await setUp(page);
  await page.waitForTimeout(700);
  await page.route("**/rest/v1/**", (route) => route.abort());
  await page.reload();
  await expect(number(page)).toContainText("100");
  await expect(page.getByText(/Couldn't get the latest/)).toBeVisible({ timeout: 20_000 });
});

test.describe("with the pages kept on the phone", () => {
  test.use({ serviceWorkers: "allow" });

  test("the app opens without signal, with the last numbers, and every page works", async ({ page, context }) => {
    await setUp(page);
    await type(page, "30 kape");
    await expect(number(page)).toContainText("70");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(700);
    // The login ran out overnight, and it can't be renewed without signal.
    await page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.endsWith("-auth-token"))!;
      const login = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...login, expires_at: 1000 }));
    });
    await page.close();
    await context.setOffline(true);

    const cold = await context.newPage();
    await cold.goto("/dashboard");
    await expect(number(cold)).toContainText("70");
    await expect(cold.getByText(/No signal/)).toBeVisible();
    await type(cold, "20 taho");
    await expect(number(cold)).toContainText("50");
    await cold.getByRole("link", { name: "Transactions", exact: true }).filter({ visible: true }).click();
    await expect(cold).toHaveURL(/transactions/);
    await expect(cold.getByRole("heading", { name: "Transactions" })).toBeVisible();
    await expect(entry(cold, "Taho")).toContainText("Not sent yet");
    if (process.env.SHOTS) await cold.screenshot({ path: `${process.env.SHOTS}/off-${test.info().project.name}.png` });
    for (const path of ["/bills", "/utang", "/account", "/goals", "/insights", "/settings"]) {
      await cold.goto(path);
      await expect(cold.locator("main h1")).toBeVisible();
      await expect(cold.locator("main").getByText(/couldn't load your (bills|debts|accounts|goals)/i)).toHaveCount(0);
    }

    await context.setOffline(false);
    await cold.goto("/dashboard");
    await expect(cold.getByText(/not (been )?sent yet/i)).toHaveCount(0, { timeout: 15_000 });
    await expect(number(cold)).toContainText("50");
  });
});

test("the phone can install it", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ display: "standalone", start_url: "/dashboard" });
  for (const { src } of manifest.icons) expect((await request.get(src)).status(), src).toBe(200);
  const worker = await request.get("/sw.js");
  expect(worker.headers()["content-type"]).toContain("javascript");
  expect(await worker.text()).not.toContain("__VERSION__");
});
