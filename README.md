# Trackr

A personal finance tracker for the Philippines. Log income and expenses, keep every account and goal in one place, and get a short AI read on your month.

🔗 **Live demo:** [trackr.leyanne.com](https://trackr.leyanne.com)

---

## Features

- **Dashboard:** overview of balance, income, expenses, and spending breakdown
- **Transactions:** log, edit, search, and filter income and expenses, with your own categories if you want them
- **Accounts:** bank, e-wallet, cash, and credit. Link a transaction to an account and its balance updates
- **Goals:** set financial goals and track your progress
- **AI Insights:** a short report from free AI models, with this month's history. Only totals per category are sent
- **Your data:** export to CSV, change your password, or delete your account and everything in it
- **Dark mode:** system-aware theme toggle
- **Responsive:** works on mobile and desktop

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Charts:** Recharts
- **Icons:** React Icons
- **Data:** Supabase (Postgres + Auth), TanStack Query, Zod
- **AI:** OpenRouter free models, with fallback
- **Tests:** Vitest

---

## Project Structure

```
src/
├── app/                   # Routes only. Pages stay thin
│   ├── (auth)/            # Login, register, forgot and reset password
│   ├── (dashboard)/       # The app itself (needs a login)
│   ├── api/insights/      # Asks the AI and saves the answer
│   └── privacy/
├── components/
│   ├── accounts/, dashboard/, goals/, insights/, settings/, transactions/
│   ├── auth/              # Login and password forms
│   ├── landing/           # Landing page sections
│   ├── layout/            # Sidebar, mobile nav, app shell
│   ├── modals/            # Add and edit forms
│   └── ui/                # Shared buttons, fields, dialogs
├── context/               # Login session and toasts
├── hooks/                 # Data hooks and form helpers
└── lib/                   # Money, dates, stats, validation, and their tests
supabase/migrations/       # Database tables, security rules, balance updates
```

---

## Getting Started

```bash
# Clone the repo
git clone https://github.com/lianxxxx/finance-tracker.git
cd finance-tracker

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

- [ ] Filipino language toggle for AI Insights
