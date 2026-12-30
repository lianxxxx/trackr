# Trackr

A money tracker for the Philippines. It answers one question: magkano pa ang pwede today? It takes what you have, sets aside your bills and savings, and splits the rest across the days until sahod.

🔗 **Live demo:** [trackr.leyanne.com](https://trackr.leyanne.com)

---

## Features

- **Pwede pa:** one number, what you can still spend today
- **Petsa de peligro:** a warning when the money will run out before sahod
- **Quick add:** type `140 milktea gcash` and it is filed. No AI involved
- **Kaya ba?:** checks a price against the days until sahod
- **Bills:** weekly, monthly or yearly, with "Bayad na" and a calendar file for reminders
- **Utang:** both ways, with part payments and a polite reminder to copy or share
- **Lipat pera:** move money between your accounts. Only the fee counts as spending
- **Resibo ng buwan:** the month as a store receipt picture, with amounts hidden unless you turn them on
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
scripts/screens.mjs        # Takes the landing page pictures from the demo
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

If the look of the app changes, run `npm run screens` to retake the landing page pictures.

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

- [ ] Filipino language toggle for AI Insights
