# Trackr v2 status

The plan is `trackr-v2.md`, in Lian's Downloads folder. Never commit it.

## Done

- **Setup.** `dev` starts from `main` at 6d18849. v2 is built in its own worktree, `finance-tracker-v2`, because the original folder has unsaved work: `AGENTS.md` and 12 screenshots in `public/features/`. Those were left alone.
- **Before any change:** lint, 24 tests and build passed. Typecheck failed in a fresh folder only, because the image types come from a file Next.js generates. `npm run typecheck` now generates it first.
- **Checks on GitHub:** lint, typecheck, tests, build and browser tests, all with made-up keys.
- **Browser tests:** phone and laptop, light and dark. Any request that leaves the computer is blocked and fails the test.
- **Step 1, the math.** Pwede pa, peligro, paydays, bills, kaya ba and quick add as plain functions. 152 tests. Three review rounds: the reviewer compared over 100,000 random payday, bill and money cases with a separate version and found no differences.

- **Step 2, the look.** Lian tried three new looks, did not want flat ones, and picked a version based on the current Trackr with depth. The others are deleted. The rules are in `DESIGN.md`.

## Now

- Step 3, the database.

## Later

- A tab left open past midnight keeps yesterday's date in the demo. Fix in step 4.
- Not tried yet: a real phone keyboard, Safari, and a real screen reader.

## Known limits of the math

- Peligro spreads a big item over the days only when it comes back within 10 days. Someone paid monthly who does a big shop every 2 weeks can be told "safe" too early. The screen should show what was left out.
- Two big buys with the same title close together count as a habit.
- Quick add guesses. With an account named exactly "Salary" or "Raket", an unknown item can read as income. The preview must show the type clearly and flip it in one tap.
- On payday before the sahod is added, the numbers look low. All three cards must use `paydayToday` to say so.
- For "Bayad na", the database must follow `dueAfterPaying` in `src/lib/schedule.ts`.

## Blocked

- Nothing.

## Needs Lian

- Nothing now. At the end: the backup, the database file and the merge.

## New packages

- `@playwright/test` (dev only): browser tests, asked for in the plan.
- `@electric-sql/pglite` (dev only): a small Postgres that runs inside the tests, so migrations never touch a real database. Asked for in the plan.

## Careful

- Do not copy `.env.local` into the worktree. It may point to the live database.
