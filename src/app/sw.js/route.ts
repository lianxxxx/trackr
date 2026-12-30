import { readFile } from "node:fs/promises";

export const dynamic = "force-static";

/** Made once per build. A new version tells phones to fetch the new files. */
export async function GET() {
  const code = await readFile("src/sw.js", "utf8");
  return new Response(code.replace("__VERSION__", Date.now().toString(36)), {
    headers: { "Content-Type": "text/javascript; charset=utf-8" },
  });
}
