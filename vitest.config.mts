import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["src/**/*.test.ts", "supabase/tests/*.test.ts"],
    env: { TZ: "Asia/Manila" },
    // Starting a Postgres takes a few seconds on a busy computer.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
