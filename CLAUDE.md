# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start Next.js dev server (localhost:3000)
npm run build    # Production build
npm run lint     # Run ESLint
npm run typecheck # TypeScript
npm test         # Vitest (src/lib/__tests__ and supabase/tests)
npm run test:browser # Playwright, needs a build first
```

## Architecture

**Trackr** is a personal finance tracker built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Supabase (auth + PostgreSQL), and OpenRouter AI.

### Route Structure

```
src/app/
  (auth)/         # login, register, forgot-password, reset-password
  (dashboard)/    # protected: dashboard, transactions, bills, utang, account, goals, insights, more, settings
  demo/           # the same views with made-up data, no login, no database
  api/insights/   # POST, no body: AI insight for the signed-in user
  privacy/
```

`page.tsx` files are thin server components (metadata only) that render a view from `src/components/<feature>/`. `AuthProvider` in `(dashboard)/layout.tsx` guards every page there, so inside it `useAuth()` always has a user.

### Data Layer

- Views never call Supabase. They use a `Store` (`src/lib/store.ts`): `liveStore` in the app, `demoStore` in the demo. The demo copies the database triggers, and `supabase/tests/demo_store.test.ts` compares the two.
- `useTransactions()`, `useAccounts()`, `useGoals()` and the others are built on `useCollection()` (TanStack Query). Mutations throw on failure: forms show the error and stay open.
- The browser talks to Supabase directly. Row level security in `supabase/migrations/` is what keeps users apart, so any new table needs its own policies.
- Account balances are updated by database triggers when a transaction, transfer or loan changes. Transfers and loans are never income or spending. Never adjust them in the app.
- Validation lives in `src/lib/schemas.ts` (Zod) and is used through `useForm()`. Raw errors go through `friendlyError()`, never straight to the screen.
- Dates are `YYYY-MM-DD` strings in Philippine time: use `src/lib/dates.ts`, not `new Date().toISOString()`. Sum money with `sumPesos()`.

### Without signal

- New entries go through `EntryContext`: kept on the phone (`src/lib/device.ts`), shown, then sent. An entry waits until the database accepts or refuses it (`wasRefused` in `src/lib/outbox.ts`).
- `src/sw.js` keeps the pages. A new page in the app must be added to its list.
- Logging out clears everything `device.ts` keeps.

### AI Insights

The server builds the prompt from the user's own totals per category, with a daily limit. Free models retire often: the list is in `src/lib/openrouter.ts`, with `openrouter/free` as the safety net. If what is sent changes, update `/privacy`.

### UI Patterns

- Shared pieces are in `src/components/ui/` (Button, fields, FormModal, ConfirmDialog, PageHeader, EmptyState). Dialogs are native `<dialog>`.
- Shared classes (card, focus ring, muted text) are in `src/lib/styles.ts`
- The look (flat white cards, colors, type) is in `DESIGN.md`. All words of the app are in `src/lib/copy/`: `en.ts` and `fil.ts` (Taglish), always the same keys. Components use `useCopy()`, everything else calls `words()` at the moment it is needed, never at the top of a file
- Charts on home use Recharts, loaded after the numbers, colored by `--chart-*` in `globals.css`
- Dark/light theming via `next-themes`
- `AppShell` holds `DesktopSidebar` (collapsible) and `MobileNav`

### Path Alias

`@/*` maps to `src/*`, use this for all internal imports.

### Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
OPENROUTER_API_KEY
```
