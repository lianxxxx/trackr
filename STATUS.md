# Trackr v2 status

The plan is `trackr-v2.md`, in Lian's Downloads folder. Never commit it.

## Done

- **Setup.** `dev` starts from `main` at 6d18849. v2 is built in its own worktree, `finance-tracker-v2`, because the original folder has unsaved work: `AGENTS.md` and 12 screenshots in `public/features/`. Those were left alone.
- **Before any change:** lint, 24 tests and build passed. Typecheck failed in a fresh folder only, because the image types come from a file Next.js generates. `npm run typecheck` now generates it first.
- **Checks on GitHub:** lint, typecheck, tests, build and browser tests, all with made-up keys.
- **Browser tests:** phone and laptop, light and dark. Any request that leaves the computer is blocked and fails the test.
- **Step 1, the math.** Pwede pa, peligro, paydays, bills, kaya ba and quick add as plain functions. 152 tests. Three review rounds: the reviewer compared over 100,000 random payday, bill and money cases with a separate version and found no differences.

- **Step 2, three looks.** `/demo` has Kalendaryo, Byahe and Kwaderno, each with home, quick add and the list. Data is made up and stays in the tab. Two reviewers, one for code and one for design; their findings were fixed, each important one with a test. Every screen is measured at 11 widths, on its side, and with text at 200%.

## Now

- Lian did not want the flat looks and asked for one based on the current Trackr, with depth. It is `/demo/trackr`: same blue, slate, DM Serif and pills, with raised and pressed pieces. Waiting for Lian's yes.
- After the yes: write `DESIGN.md` from it, then step 3, the database.

## After the choice

- Delete the two other looks, `looks.ts`, `DemoBar` and the `[look]` route.
- A tab left open past midnight keeps yesterday's date in the demo. Fix before the real app uses the same parts (step 4).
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

- Say yes or what to change on `/demo/trackr`.

## New packages

- `@playwright/test` (dev only): browser tests, asked for in the plan.

## Careful

- Do not copy `.env.local` into the worktree. It may point to the live database.
