# Trackr v2 status

The plan is `trackr-v2.md`, in Lian's Downloads folder. Never commit it.

## Done

- **Setup.** `dev` starts from `main` at 6d18849. v2 is built in its own worktree, `finance-tracker-v2`, because the original folder has unsaved work: `AGENTS.md` and 12 screenshots in `public/features/`. Those were left alone.
- **Before any change:** lint, 24 tests and build passed. Typecheck failed in a fresh folder only, because the image types come from a file Next.js generates. `npm run typecheck` now generates it first.
- **Checks on GitHub:** lint, typecheck, tests, build and browser tests, all with made-up keys.
- **Browser tests:** phone and laptop, light and dark. Any request that leaves the computer is blocked and fails the test.

## Now

- Step 1, the math.

## Blocked

- Nothing.

## Needs Lian

- Nothing yet. The first stop is step 2: pick one of the three looks.

## New packages

- `@playwright/test` (dev only): browser tests, asked for in the plan.

## Careful

- Do not copy `.env.local` into the worktree. It may point to the live database.
