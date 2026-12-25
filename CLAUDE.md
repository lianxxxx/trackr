# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start Next.js dev server (localhost:3000)
npm run build    # Production build
npm run lint     # Run ESLint
npm run typecheck # TypeScript
npm test         # Vitest (src/lib/__tests__)
```

## Architecture

**Trackr** is a personal finance tracker built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Supabase (auth + PostgreSQL), and OpenRouter AI.

### Route Structure

```
src/app/
  (auth)/         # login, register, forgot-password, reset-password
  (dashboard)/    # protected: dashboard, transactions, account, goals, insights, settings
  api/insights/   # POST, no body: AI insight for the signed-in user
  privacy/
```

`page.tsx` files are thin server components (metadata only) that render a view from `src/components/<feature>/`. `AuthProvider` in `(dashboard)/layout.tsx` guards every page there, so inside it `useAuth()` always has a user.

### Data Layer

- `useTransactions()`, `useAccounts()`, `useGoals()` are built on `useCollection()` (TanStack Query). Mutations throw on failure: forms show the error and stay open.
- The browser talks to Supabase directly. Row level security in `supabase/migrations/` is what keeps users apart, so any new table needs its own policies.
- Account balances are updated by a database trigger when a linked transaction changes. Never adjust them in the app.
- Validation lives in `src/lib/schemas.ts` (Zod) and is used through `useForm()`. Raw errors go through `friendlyError()`, never straight to the screen.
- Dates are `YYYY-MM-DD` strings in Philippine time: use `src/lib/dates.ts`, not `new Date().toISOString()`. Sum money with `sumPesos()`.

### AI Insights

The server builds the prompt from the user's own totals per category, with a daily limit. Free models retire often: the list is in `src/lib/openrouter.ts`, with `openrouter/free` as the safety net. If what is sent changes, update `/privacy`.

### UI Patterns

- Shared pieces are in `src/components/ui/` (Button, fields, FormModal, ConfirmDialog, PageHeader, EmptyState). Dialogs are native `<dialog>`.
- Shared classes (card, focus ring, muted text) are in `src/lib/styles.ts`
- Charts use Recharts, colored by the `--chart-*` variables in `globals.css`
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
