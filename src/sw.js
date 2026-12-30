// Lets Trackr open without signal. It keeps the pages and their code, never money
// data: that is in src/lib/device.ts. Served by src/app/sw.js/route.ts, which puts
// in the version, so every release brings its own set of files.
const CACHE = "trackr-__VERSION__";
const PAGES = [
  "/dashboard", "/transactions", "/bills", "/utang", "/account",
  "/goals", "/insights", "/more", "/settings", "/login",
];
/** On a weak signal, use the kept page after this long. */
const WAIT_MS = 4000;

async function keepPages() {
  const cache = await caches.open(CACHE);
  const files = new Set();
  await Promise.all(
    PAGES.map(async (page) => {
      const response = await fetch(page, { cache: "reload" });
      if (!response.ok) throw new Error(`${page}: ${response.status}`);
      const html = await response.clone().text();
      for (const [, file] of html.matchAll(/(static\/(?:chunks|css|media)\/[^"'\\\s)<]+)/g)) {
        files.add(`/_next/${file.replaceAll("&amp;", "&")}`);
      }
      await cache.put(page, response);
    }),
  );
  await Promise.all(
    [...files].map(async (file) => {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      if (file.includes(".css")) {
        const css = await response.clone().text();
        const fonts = [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)]
          .map(([, url]) => new URL(url, new URL(file, location.origin)))
          .filter((url) => url.origin === location.origin);
        await cache.addAll([...new Set(fonts.map(String))]);
      }
      await cache.put(file, response);
    }),
  );
}

async function dropOld() {
  for (const name of await caches.keys()) {
    if (name.startsWith("trackr-") && name !== CACHE) await caches.delete(name);
  }
  await self.clients.claim();
}

/** A full or broken storage must not stop the app from loading. */
const keptFile = (key) =>
  caches.open(CACHE).then((cache) => cache.match(key)).catch(() => undefined);

async function page(request, pathname) {
  const kept = await keptFile(pathname);
  const fresh = fetch(request);
  if (!kept) return fresh;
  const slow = new Promise((resolve) => setTimeout(() => resolve(kept), WAIT_MS));
  return Promise.race([fresh, slow]).catch(() => kept);
}

/** These have a hash in their name, so a kept one is never old. */
async function file(request) {
  const kept = await keptFile(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    void caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
  }
  return response;
}

self.addEventListener("install", (event) => event.waitUntil(keepPages()));
self.addEventListener("activate", (event) => event.waitUntil(dropOld()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/_next/static/")) event.respondWith(file(request));
  else if (request.mode === "navigate" && PAGES.includes(url.pathname)) {
    event.respondWith(page(request, url.pathname));
  }
});
