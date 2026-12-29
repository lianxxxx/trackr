import { test as base, expect } from "@playwright/test";

/** Like the normal test, but any request that leaves this computer fails it. */
export const test = base.extend<{ localOnly: void }>({
  localOnly: [
    async ({ context }, use) => {
      const outside: string[] = [];
      await context.route(
        (url) => !["localhost", "127.0.0.1"].includes(url.hostname),
        (route) => {
          outside.push(new URL(route.request().url()).origin);
          return route.abort();
        },
      );
      await use();
      expect(outside, "requests that tried to leave this computer").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
