# Trackr

A money tracker for the Philippines. It answers one question: how much can I still spend today? It takes what you have, sets aside your bills and savings, and splits the rest across the days until payday.

🔗 **Live demo:** [trackr.leyanne.com](https://trackr.leyanne.com)

---

## Features

- **Safe to spend today:** one number, what you can still spend today
- **Early warning:** a warning when the money will run out before payday
- **Quick add:** type `140 milktea gcash` and it is filed. No AI involved
- **Can I afford it?** checks a price against the days until payday
- **Bills:** weekly, monthly or yearly, with "Mark paid" and a calendar file for reminders
- **English or Filipino:** switch any time, with Filipino words the way people really say them
- **Debts:** both ways, with part payments and a polite reminder to copy or share
- **Transfers:** move money between your accounts. Only the fee counts as spending
- **Monthly receipt:** the month as a store receipt picture, with amounts hidden unless you turn them on
- **Accounts, goals and insights:** where the money is, what you save for, and where it went
- **AI Insights:** a short report from free AI models. Only totals per category are sent
- **Your data:** export to CSV, change your password, or delete your account and everything in it
- **Without signal:** installs to the home screen, opens offline, and sends your entries later, once each
- **Light and dark, phone and laptop**

Try it without an account: [trackr.leyanne.com/demo](https://trackr.leyanne.com/demo). The data there is made up and stays in your browser.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Icons:** React Icons
- **Data:** Supabase (Postgres + Auth), TanStack Query, Zod
- **AI:** OpenRouter free models, with fallback
- **Tests:** Vitest, PGlite (a small Postgres inside the tests), Playwright

---

## Project Structure

```
src/
├── app/                   # Routes only. Pages stay thin
│   ├── (auth)/            # Login, register, forgot and reset password
│   ├── (dashboard)/       # The app itself (needs a login)
│   ├── demo/              # The same app with made-up data, no login
│   ├── api/insights/      # Asks the AI and saves the answer
│   └── privacy/
├── components/
│   ├── home/, transactions/, bills/, utang/, accounts/, goals/, insights/, settings/
│   ├── auth/              # Login and password forms
│   ├── landing/           # Landing page sections
│   ├── layout/            # Sidebar, mobile nav, app shell
│   ├── modals/            # Add and edit forms
│   └── ui/                # Shared buttons, fields, dialogs
├── context/               # Login session and toasts
├── hooks/                 # Data hooks and form helpers
└── lib/                   # Money, dates, stats, validation, and their tests
e2e/                       # Browser tests, on a made-up Supabase
supabase/migrations/       # Database tables, security rules, balance updates
supabase/undo/             # Takes a migration back
```

---

## Getting Started

```bash
# Clone the repo
git clone https://github.com/lianxxxx/trackr.git
cd trackr

# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# then add your OpenRouter API key and Supabase credentials

# Set up the database: run the files in supabase/migrations, in order,
# in the Supabase SQL editor. If you ever run an old file again, run every
# file after it again too

# Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

Before you push:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:browser
```


Run new database files before you deploy the code that needs them.

For password reset emails, add `/reset-password` on your domain to the redirect URLs in Supabase (Authentication, URL Configuration).

---

## Environment Variables

```env
OPENROUTER_API_KEY=your_openrouter_api_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Get a free OpenRouter key at [openrouter.ai](https://openrouter.ai), and grab your Supabase credentials from your project settings under **API**.

---

## Roadmap

- [ ] AI Insights in Filipino (the rest of the app has it)
