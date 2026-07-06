# Personal OS

A multi-user personal finance and career tracker built with Next.js, TypeScript, Tailwind CSS, Recharts, Prisma, and SQLite (Postgres in production).

Every user signs up with email + password and gets a private workspace: their own salary, bank balances, expenses, loans, skills, roadmap, daily plan, and job pipeline.

## Features

- Email + password authentication with signed session cookies (no third-party auth service)
- Per-user data isolation — every table is scoped to the signed-in user
- KPI dashboard for income, EMI load, monthly gap, and total debt
- Loan tracker with month-by-month EMI payment checklist
- Debt balance and payoff projection charts
- Expense and income logging with monthly budget summary
- Daily execution checklist with server-action updates
- Skill score tracker and six-month career roadmap (new users get a starter template)
- Job application pipeline with editable statuses and activity notes
- Per-user API token for mobile/automation access (rotatable from the dashboard)

## Database

The app uses Prisma Client with a local SQLite database at `prisma/dev.db`.

```bash
npm run db:generate
npm run db:push
npm run db:seed   # optional demo account
```

Use `npm run db:reset` to recreate the tables and reseed the demo account.

## Run Locally

```bash
npm install
npm run db:generate
npm run db:push
npm run dev
```

Open `http://localhost:3000` and create your account at `/signup`.

Optional: `npm run db:seed` creates a demo login — `demo@personalos.local` / `demo12345`.

## Environment

Copy `.env.example` to `.env`:

- `DATABASE_URL` — SQLite locally, Postgres in production
- `AUTH_SECRET` — long random string used to sign session cookies (required in production)

## Mobile / Automation API

Each user has an API token, shown in the "Mobile API Access" panel on the dashboard.
Send it as a bearer header:

```bash
curl -H "Authorization: Bearer <apiToken>" https://your-domain.com/api/mobile/overview
```

Endpoints:

- `GET /api/mobile/overview` — month summary (balances, income, expenses, EMI)
- `GET /api/mobile/loans` — loans with payment schedules and progress
- `POST /api/mobile/loans` — `{ lender, emi, monthsLeft, startMonth? (YYYY-MM), priority? }`
- `POST /api/mobile/expenses` — `{ title, amount, category?, paymentMode?, notes?, spentAt? }`
- `POST /api/mobile/income` — `{ source?, amount, month?, notes?, receivedAt? }`
- `POST /api/mobile/bank-accounts` — `{ name, type?, balance, isPrimary? }`

Full connection and integration guide (Supabase setup, auth, request/response
examples, client code): [BACKEND_API.md](BACKEND_API.md)

## Deploy

Use Vercel for the app and Supabase Postgres for the production database.

See [DEPLOYMENT.md](DEPLOYMENT.md).
