# Trackr v2 status

The plan is `trackr-v2.md`, in Lian's Downloads folder. Never commit it.

## Done

- **Setup.** `dev` starts from `main` at 6d18849. v2 is built in its own worktree, `finance-tracker-v2`, because the original folder has unsaved work: `AGENTS.md` and 12 screenshots in `public/features/`. Those were left alone.
- **Before any change:** lint, 24 tests and build passed. Typecheck failed in a fresh folder only, because the image types come from a file Next.js generates. `npm run typecheck` now generates it first.
- **Checks on GitHub:** lint, typecheck, tests, build and browser tests, all with made-up keys.
- **Browser tests:** phone and laptop, light and dark. Any request that leaves the computer is blocked and fails the test.
- **Step 1, the math.** Pwede pa, peligro, paydays, bills, kaya ba and quick add as plain functions. 152 tests. Three review rounds: the reviewer compared over 100,000 random payday, bill and money cases with a separate version and found no differences.
- **Step 2, the look.** Lian tried three new looks, did not want flat ones, and picked a version based on the current Trackr with depth. The others are deleted. The rules are in `DESIGN.md`.
- **Step 3, the database.** One new file, `supabase/migrations/20261230000000_money_plans.sql`, and one to undo it in `supabase/undo/`. Tested on an empty database and on one with rows, run twice, with what the live app sends, and with one user trying to reach another's rows. A fresh reviewer found no way across users and no wrong balance. Its fixes are in, with tests.
- **Step 4, the real app.** Home, quick add, kaya ba and the list run on the real data and on the demo with the same code. A made-up Supabase that runs the real migrations is used in the browser tests. A fresh reviewer found 12 things, mostly with slow or lost internet. All are fixed with tests, except the old dashboard charts, which are decided in step 6.

- **Step 5, Bills, Utang and Lipat pera.** A made-up month runs on the real database rules and on the demo, and both end with the same balances. The fresh reviewer broke four things: a lost answer saved a transfer or utang twice, an old screen undid a bill payment, a weekly bill turned monthly got the wrong day, and deleting a bill turned its payment into spending. All fixed with tests, with the smaller findings. The fixes are on the step 6 branch, so steps 5 and 6 went into `dev` together.
- **Step 6, the whole app in the new look.** Old charts are gone, with `recharts` and `react-loading-skeleton`. Every page is opened at 14 sizes, with text at 200%, and the contrast of all text is measured in light and dark.
- **Step 7, without signal.** Trackr installs, opens and shows the last numbers without signal, also when the login ran out meanwhile. Entries wait on the phone and are sent later. Tested with 5 entries made offline, a lost answer and a connection that drops in the middle: each arrives once. Logging out clears the device, also offline.
- **Step 8, Buwanang resibo.** A month becomes a store receipt picture, made on the phone and sent nowhere. Percents by default; amounts only when turned on, and off again every time. No titles, notes, accounts or typed categories, because those can hold a name. No jokes when the money is out.
- **Step 9, faster.** Measured on a phone screen with the computer slowed 4 times and slow 4G, with 5,000 entries and a made-up database on the same computer:

  | | Live version | v2 before | v2 now |
  | --- | --- | --- | --- |
  | Landing page | 1.6 s, 227 KB of code | 1.9 s, 171 KB | 1.4 s, 171 KB |
  | Home, first time | 6.2 s, 393 KB of code | 15.4 s, 383 KB | 6.0 s, 326 KB |
  | Home, next time | not measured | not measured | 1.5 s |
  | Open the list | not measured | 7.6 s | 0.8 s |
  | One letter in search | not measured | 3.3 s | 0.2 s |

  The causes: a new number formatter was made for every amount, entries were loaded 1,000 at a time one after the other, and the form checker brought its errors in 50 languages. Part of the change in the first row that loads data is that the made-up database now zips its answers, like the real one does.
- **The old look is back.** After seeing v2, Lian asked for the design of the live Trackr again, with all the new features kept. The landing page and its pictures come straight from `main`, plus a link to the demo. All words are English again, the old menu names and the paged transactions list are back, and "Safe to spend today" sits under the three old cards. This replaces the look from steps 2 and 6.
- **English and Filipino.** A switch in Settings, the sidebar, More and the login pages changes every word of the app, with form errors and messages. English is the default and the choice stays on the device. Tests check that both lists have the same words and that every page fits all sizes in Filipino. Only English: landing page, privacy page, AI report, browser tab titles, category names.

## Now

- The pull request from `dev` to `main` is ready for Lian. Steps 5 to 9 went into `dev` together, because the fixes from each review were made on the newest step.

## Later

- Not tried yet: a real phone keyboard, Safari, a real screen reader, and opening the calendar file in Google Calendar and on an iPhone. Some calendars ignore the reminder inside a file.

## Known limits of the database

- Tested with one connection at a time. Two phones at once is safe by how the locks work, but only a real Postgres can show it.
- Deleting two months of payments for one bill in one go puts back only the later due date.

## Known limits of the math

- Peligro spreads a big item over the days only when it comes back within 10 days. Someone paid monthly who does a big shop every 2 weeks can be told "safe" too early. The screen should show what was left out.
- Two big buys with the same title close together count as a habit.
- Quick add guesses. With an account named exactly "Salary" or "Raket", an unknown item can read as income. The preview must show the type clearly and flip it in one tap.
- On payday before the sahod is added, the numbers look low. All three cards must use `paydayToday` to say so.
- For "Bayad na", the database must follow `dueAfterPaying` in `src/lib/schedule.ts`.

## Known limits without signal

- Only new entries, and undoing the last one, work without signal. Editing, deleting, bills, utang and transfers ask for internet and say so.
- If the answer to an entry was lost, and that entry is then deleted on another phone before the first phone tries again, it comes back once.
- A phone can clear a website's storage after weeks without use. Installing to the home screen makes that less likely.

## Blocked

- Nothing.

## Needs Lian

- Nothing now. At the end: the backup, the database file and the merge.

## New packages

- `recharts`: the two charts on home, as in the live Trackr. It loads after the numbers, so it does not slow them down.
- `@playwright/test` (dev only): browser tests, asked for in the plan.
- `@electric-sql/pglite` (dev only): a small Postgres that runs inside the tests, so migrations never touch a real database. Asked for in the plan.

## Careful

- Do not copy `.env.local` into the worktree. It may point to the live database.
